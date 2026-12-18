import FolderCard from "@/components/FolderCard";
import type { DataProps } from "@/types/portfolio";
import { motion } from "framer-motion";
import Carousel from "react-multi-carousel";
import "react-multi-carousel/lib/styles.css";
import { useMemo, useState } from "react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.1, 0.25, 1] as const,
    },
  },
};

const responsive = {
  desktop: {
    breakpoint: { max: 3000, min: 1024 },
    items: 3,
    slidesToSlide: 1,
  },
  tablet: {
    breakpoint: { max: 1024, min: 768 },
    items: 2,
    slidesToSlide: 1,
  },
  mobile: {
    breakpoint: { max: 767, min: 0 },
    items: 1,
    slidesToSlide: 1,
  },
};

function Project({ data }: DataProps): React.JSX.Element {
  const [isRendered, setIsRendered] = useState(false);
  const [isCarouselPaused, setIsCarouselPaused] = useState(false);
  const [isCarouselFocused, setIsCarouselFocused] = useState(false);

  const sortedProjects = useMemo(
    () =>
      data?.projects
        ? [...data.projects].sort((a, b) => (a.id ?? 0) - (b.id ?? 0))
        : [],
    [data],
  );

  return (
    <div
      id="projects"
      className="relative w-full lg:min-h-screen items-center justify-center flex flex-col pt-16 md:pt-24 lg:pt-16 pb-2 overflow-hidden"
    >
      <h1 className="text-3xl md:text-4xl lg:text-5xl font-special-gothic text-white mb-6">
        Projects
      </h1>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, margin: "-100px" }}
        onAnimationComplete={() => setIsRendered(true)}
        style={isRendered ? undefined : { willChange: "opacity" }}
        className="z-10 mx-auto w-full max-w-lg px-2 md:max-w-[97%] md:px-8"
      >
        {sortedProjects.length > 0 && (
          <div
            className="relative"
            onMouseEnter={() => setIsCarouselPaused(true)}
            onMouseLeave={() => setIsCarouselPaused(false)}
            onFocus={() => setIsCarouselFocused(true)}
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setIsCarouselFocused(false);
              }
            }}
          >
            <div className="pointer-events-none absolute top-0 left-0 z-10 hidden h-full w-12 bg-linear-to-r from-rich-black via-rich-black/50 to-transparent md:block" />
            <div className="pointer-events-none absolute top-0 right-0 z-10 hidden h-full w-12 bg-linear-to-l from-rich-black via-rich-black/50 to-transparent md:block" />
            <Carousel
              responsive={responsive}
              infinite={true}
              autoPlay={isRendered && !isCarouselPaused && !isCarouselFocused}
              autoPlaySpeed={4000}
              pauseOnHover={true}
              keyBoardControl={true}
              customTransition="transform 500ms ease-in-out"
              transitionDuration={500}
              containerClass="carousel-container"
              arrows={false}
              itemClass="flex px-2 pb-5 md:block md:px-3 md:pb-8"
              showDots={true}
              renderDotsOutside={true}
              dotListClass="custom-dot-list-style"
              className="pt-3"
            >
              {sortedProjects.map((project, index) => (
                <motion.div
                  key={project.id ?? index}
                  variants={cardVariants}
                  style={
                    isRendered
                      ? undefined
                      : { willChange: "transform, opacity" }
                  }
                  className="mx-auto flex w-full min-w-0 md:block md:h-full"
                >
                  <FolderCard project={project} skills={data?.skills ?? []} />
                </motion.div>
              ))}
            </Carousel>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default Project;
