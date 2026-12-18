import { useId } from "react";
import type { ReactNode } from "react";
import { AlignLeft, CodeXml, Layers, X } from "lucide-react";
import { urlFor } from "@/data/sanity";
import type { PortfolioData, Project } from "@/types/portfolio";
import githubIcon from "@/assets/svg/GitHub_Invertocat_White_Clearspace.svg";

interface FolderCardProps {
  project: Project;
  skills: PortfolioData["skills"];
}

const actionClass = "folder-card-action inline-grid size-11 shrink-0 place-items-center rounded-xl border border-zinc-700/70 bg-zinc-900/70 text-zinc-300 transition-colors hover:border-zinc-500 hover:bg-zinc-700 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-halloween-orange";

function normalizeSkillName(name: string) {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function findStackIcon(technology: string, skills: PortfolioData["skills"]) {
  const name = normalizeSkillName(technology);
  const available = skills
    .filter(({ icon }) => icon)
    .map((skill) => ({ name: normalizeSkillName(skill.name), icon: skill.icon }));

  if (/\breact[ -]+native\b/.test(name)) {
    const react = available.find((skill) => skill.name === "react");
    if (react) return react.icon;
  }

  return available
    .filter((skill) => skill.name && name.includes(skill.name))
    .sort((a, b) => b.name.length - a.name.length)[0]?.icon;
}

function FolderCardPopover({ label, icon, children }: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  const id = useId();
  const titleId = `${id}-title`;

  return (
    <>
      <button
        type="button"
        className={actionClass}
        aria-label={label}
        aria-haspopup="dialog"
        popoverTarget={id}
      >
        {icon}
      </button>
      <dialog
        id={id}
        popover="auto"
        aria-labelledby={titleId}
        className="folder-card-popover overscroll-contain rounded-2xl border border-zinc-700 bg-[#222225] px-4 pb-4 text-zinc-100 shadow-2xl shadow-black/50"
        onMouseDown={(event) => event.stopPropagation()}
        onTouchStart={(event) => event.stopPropagation()}
        onKeyUp={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 flex items-center justify-between gap-2 border-b border-zinc-700/70 bg-[#222225]">
          <p id={titleId} className="font-lexend text-sm font-semibold">{label}</p>
          <button
            type="button"
            aria-label={`Close ${label.toLowerCase()}`}
            popoverTarget={id}
            popoverTargetAction="hide"
            className="-mr-2 grid size-11 shrink-0 place-items-center rounded-lg text-zinc-400 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-halloween-orange"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="pt-3 font-lexend text-sm text-zinc-300">{children}</div>
      </dialog>
    </>
  );
}

export default function FolderCard({ project, skills }: FolderCardProps) {
  const technologies = project.technologies ?? [];

  return (
    <article className="@container isolate flex w-full min-w-0 flex-col overflow-hidden rounded-[1.65rem] border border-white/10 bg-[#101012] p-1.5 shadow-[0_12px_28px_#0004] transition-colors hover:border-zinc-600/70 md:h-[88%]">
      <div className="grid grow grid-cols-1 grid-rows-[auto_1fr] overflow-hidden rounded-[1.25rem] md:grid-rows-[1fr_1fr]">
        <div className="relative aspect-video md:aspect-auto">
          <img
            src={urlFor(project.project_image).url()}
            alt={project.name}
            className="absolute inset-0 size-full scale-[0.995] rounded-[1.25rem] object-cover opacity-90 md:static"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/35 via-transparent to-transparent" />
          <span className="absolute top-2 right-2 max-w-[calc(100%-1rem)] rounded-full border border-white/10 bg-black/65 px-2.5 py-1 font-lexend text-[10px] font-semibold tracking-widest wrap-anywhere text-white uppercase backdrop-blur-md md:top-3 md:right-3 md:max-w-[calc(100%-1.5rem)] md:px-3">
            {project.type}
          </span>
        </div>

        <div className="relative z-10 -mt-[calc(var(--folder-tab-height)+var(--folder-face-lift))] flex flex-col [--folder-tab-height:clamp(2rem,12cqi,3.5rem)] [--folder-face-lift:clamp(0.375rem,2cqi,0.75rem)] md:min-h-24 md:[--folder-tab-height:4rem] md:[--folder-face-lift:0.75rem]">
          <div
            aria-hidden="true"
            className="pointer-events-none relative h-(--folder-tab-height) shrink-0 text-[#222225]"
          >
            {/* Keep the corner radii fixed as the middle slope scales. */}
            <div className="absolute inset-y-0 left-0 w-[38%] rounded-tl-xl bg-current" />
            <div className="absolute inset-x-0 -bottom-1 top-[55%] rounded-tr-xl bg-current" />
            <svg
              className="absolute top-0 left-[calc(38%-2px)] h-full w-[16%] fill-current"
              viewBox="0 0 100 40"
              preserveAspectRatio="none"
            >
              <path d="M0 0H10C38 0 62 22 90 22H100V40H0Z" />
            </svg>
          </div>

          <div className="relative flex grow flex-col justify-between gap-5 bg-[#222225] px-[clamp(0.5rem,4cqi,1rem)] pb-4 max-md:min-h-[clamp(9.5rem,45cqi,12rem)] md:gap-3 md:px-5">
            <h2 className="font-special-gothic text-[clamp(1rem,5.2cqi,1.125rem)] font-normal leading-tight tracking-widest wrap-anywhere text-white md:text-lg">
              {project.name}
            </h2>

            <div className="flex flex-wrap items-center justify-between gap-2 md:items-end md:gap-x-3">
              <span className="font-special-gothic text-[clamp(1.125rem,6.5cqi,1.5rem)] leading-tight font-semibold tracking-wider text-zinc-100 tabular-nums md:text-2xl md:leading-11">
                {project.year} <span className="font-lexend font-normal text-xs tracking-tight">Year</span>
              </span>
              <div className="folder-card-actions ml-auto flex max-w-full flex-wrap items-center justify-end gap-1 md:gap-1.5">
                <FolderCardPopover label="Description" icon={<AlignLeft size={18} aria-hidden="true" />}>
                  <p className="leading-relaxed whitespace-pre-line wrap-break-word">
                    {project.description || "No description available."}
                  </p>
                </FolderCardPopover>

                <FolderCardPopover label="Tech stack" icon={<Layers size={18} aria-hidden="true" />}>
                  {technologies.length > 0 ? (
                    <ul className="flex flex-wrap gap-2">
                      {technologies.map((technology, index) => {
                        const icon = findStackIcon(technology, skills);
                        return (
                          <li
                            key={`${technology}-${index}`}
                            className="inline-flex max-w-full items-center gap-2 rounded-full border border-zinc-600/70 bg-zinc-800 px-2.5 py-1.5 text-xs font-medium wrap-anywhere text-zinc-100"
                          >
                            {icon ? (
                              <img src={urlFor(icon).url()} alt="" className="size-4 shrink-0 object-cover" />
                            ) : (
                              <CodeXml size={16} className="shrink-0 text-zinc-400" aria-hidden="true" />
                            )}
                            {technology}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p>No technologies listed.</p>
                  )}
                </FolderCardPopover>

                <a
                  href={project.repository}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${project.name} on GitHub (opens in a new tab)`}
                  className={actionClass}
                >
                  <img src={githubIcon} alt="" className="size-7" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
