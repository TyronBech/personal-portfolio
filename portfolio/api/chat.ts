import type { VercelRequest, VercelResponse } from "@vercel/node";
import { setTimeout as delay } from "node:timers/promises";
import { GoogleGenerativeAI, GoogleGenerativeAIFetchError } from "@google/generative-ai";
import type { ChatSession, Content } from "@google/generative-ai";
import { createClient } from "@sanity/client";

const CHAT_TIMEOUT_MS = 30_000;
const RETRYABLE_GEMINI_STATUSES = new Set([500, 502, 503, 504]);

async function sendToGemini(chat: ChatSession, message: string, signal: AbortSignal) {
  signal.throwIfAborted();

  try {
    return await chat.sendMessage(message, { signal });
  } catch (error) {
    if (!(error instanceof GoogleGenerativeAIFetchError) ||
        error.status === undefined || !RETRYABLE_GEMINI_STATUSES.has(error.status)) {
      throw error;
    }

    console.warn("Retrying Gemini chat request", { status: error.status });
    await delay(500 + Math.random() * 250, undefined, { signal });
    signal.throwIfAborted();
    return chat.sendMessage(message, { signal });
  }
}

interface RequestBody {
  message: string;
  history: Content[];
}

interface SanityProject {
  title: string | null;
  description: string | null;
  additional_info: string | null;
  technologies: string[] | null;
}

interface SanityExperience {
  company: string | null;
  role: string | null;
  description: string[] | string | null;
  additional_info: string | null;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Enable simple CORS headers for local/cross-origin development if needed
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ error: "Method not allowed. Only POST requests are supported." });
  }

  const { message, history } = (req.body ?? {}) as Partial<RequestBody>;

  if (!message || typeof message !== "string") {
    return res
      .status(400)
      .json({
        error: "Missing or invalid 'message' field in the request body.",
      });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error(
      "Backend Error: GEMINI_API_KEY is not set in environment variables.",
    );
    return res
      .status(500)
      .json({
        error:
          "Chat functionality is currently unavailable. Please configure the AI credentials.",
      });
  }

  const controller = new AbortController();
  const deadline = setTimeout(() => controller.abort(), CHAT_TIMEOUT_MS);
  let stage: "portfolio context" | "Gemini" = "portfolio context";

  try {
    const sanity = createClient({
      projectId: process.env.SANITY_PROJECT_ID || "ubpspdu3",
      dataset: process.env.SANITY_DATASET || "production",
      useCdn: true,
      apiVersion: "2023-01-01",
    });

    // Query the portfolio context using aliases for schema differences.
    const sanityData = await sanity.fetch<{
      profile: {
        name: string | null;
        bio: string | null;
        skills: string[] | null;
      } | null;
      projects: SanityProject[] | null;
      experience: SanityExperience[] | null;
      chatbot: {
        systemInstruction: string | null;
      } | null;
    }>(`{
      "profile": *[_type == "profile"][0]{
        "name": coalesce(first_name + " " + last_name, name),
        "bio": coalesce(about, bio, message),
        "skills": skills[].name
      },
      "projects": *[_type == "project"]{
        "title": coalesce(name, title),
        description,
        additional_info,
        technologies
      },
      "experience": *[_type == "experience"]{
        company,
        role,
        description,
        additional_info
      },
      "chatbot": *[_type == "chatbot"][0]{
        "systemInstruction": coalesce(systemInstruction, instruction)
      }
    }`, {}, { signal: controller.signal });

    // 4. Data Serialization: Clean, robust conversion to Markdown structure
    const profileName = sanityData.profile?.name || "the portfolio owner";
    const profileBio =
      sanityData.profile?.bio || "A passionate software developer.";
    const profileSkills = Array.isArray(sanityData.profile?.skills)
      ? sanityData.profile.skills.filter(Boolean).join(", ")
      : "Software Engineering, TypeScript, React";

    const projectsMarkdown =
      Array.isArray(sanityData.projects) && sanityData.projects.length > 0
        ? sanityData.projects
            .map((p) => {
              const title = p.title || "Untitled Project";
              const desc = p.description || "No description provided.";
              const tech = Array.isArray(p.technologies)
                ? p.technologies.filter(Boolean).join(", ")
                : "";
              const additionalInfo = p.additional_info?.trim()
                ? `\n  Additional AI context: ${p.additional_info.trim()}`
                : "";
              return `- **${title}**: ${desc}${tech ? ` (Built with: ${tech})` : ""}${additionalInfo}`;
            })
            .join("\n")
        : "- No projects listed currently.";

    const experienceMarkdown =
      Array.isArray(sanityData.experience) && sanityData.experience.length > 0
        ? sanityData.experience
            .map((e) => {
              const role = e.role || "Software Developer";
              const company = e.company || "Technology Company";
              const desc = Array.isArray(e.description)
                ? e.description.filter(Boolean).join(" ")
                : e.description || "No job details provided.";
              const additionalInfo = e.additional_info?.trim()
                ? `\n  Additional AI context: ${e.additional_info.trim()}`
                : "";
              return `- **${role}** at **${company}**: ${desc}${additionalInfo}`;
            })
            .join("\n")
        : "- No work experience listed currently.";

    const aiKnowledgeBase = `
CONTEXT KNOWLEDGE BASE:

PROFILE DETAILS:
- Name: ${profileName}
- Bio/Background: ${profileBio}
- Key Skills: ${profileSkills}

PROJECTS:
${projectsMarkdown}

WORK EXPERIENCE:
${experienceMarkdown}
`.trim();

    // 5. Dynamic System Instruction with Persona Rules and Knowledge Base Context
    let instructionTemplate = sanityData.chatbot?.systemInstruction;
    if (!instructionTemplate) {
      console.warn("Backend Warning: Chatbot system instruction not found in Sanity. Falling back to environment variable.");
      instructionTemplate = process.env.CHAT_SYSTEM_INSTRUCTION;
    }

    if (!instructionTemplate) {
      console.error(
        "Backend Error: No chatbot system instruction configured (neither Sanity nor environment variable)."
      );
      return res.status(500).json({
        error:
          "Chat functionality is currently unavailable. Please configure the system instructions.",
      });
    }

    const resolvedInstruction = instructionTemplate.replace(/{{profileName}}/g, profileName);
    const systemInstruction = `${resolvedInstruction}\n\n${aiKnowledgeBase}`;

    stage = "Gemini";
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-helium",
      systemInstruction: systemInstruction,
    });

    // Make sure we format history turns to align with Content interface
    const safeHistory = Array.isArray(history)
      ? history.map((turn) => ({
          role: turn.role === "user" ? "user" : "model",
          parts: Array.isArray(turn.parts)
            ? turn.parts
            : [{ text: String(turn.parts || "") }],
        }))
      : [];

    const chat = model.startChat({
      history: safeHistory,
    });

    const result = await sendToGemini(chat, message, controller.signal);
    const responseText = result.response.text();

    return res.status(200).json({ response: responseText });
  } catch (error: unknown) {
    const status = error instanceof GoogleGenerativeAIFetchError ? error.status : undefined;
    const timedOut = controller.signal.aborted;
    console.error("Chat request failed", { stage, status, timedOut });

    if (timedOut) {
      return res.status(504).json({
        error: "The assistant took too long to respond. Please try again.",
      });
    }
    if (status === 429) {
      return res.status(429).json({
        error: "The assistant has reached its rate limit or daily quota. Please try again later.",
      });
    }
    if (status !== undefined && RETRYABLE_GEMINI_STATUSES.has(status)) {
      return res.status(503).json({
        error: "The assistant is temporarily unavailable. Please try again shortly.",
      });
    }
    if (status === 404) {
      return res.status(502).json({
        error: "The requested AI model is currently unavailable. Please contact the administrator.",
      });
    }
    if (status === 400 && error instanceof Error &&
        /context window|token count|too many tokens|max(?:imum)? (?:number of )?tokens/i.test(error.message)) {
      return res.status(400).json({
        error: "The conversation exceeds the model's token limit. Please refresh and try a shorter message.",
      });
    }

    return res.status(500).json({
      error: "The assistant couldn't respond. Please try again.",
    });
  } finally {
    clearTimeout(deadline);
  }
}
