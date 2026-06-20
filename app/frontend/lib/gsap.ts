"use client";

// Single place that registers GSAP plugins so ScrollTrigger is available
// app-wide. Import { gsap, ScrollTrigger } from here.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };
