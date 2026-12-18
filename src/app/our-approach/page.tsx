import type { Metadata } from "next";
import ApproachExperience from "@/components/approach/ApproachExperience";

const description =
  "The NewFuture Therapy ethos: a compassionate, curious and connected approach to therapy rooted in understanding.";

export const metadata: Metadata = {
  title: "Our approach",
  description,
  alternates: { canonical: "/our-approach" },
  openGraph: {
    title: "Our approach | NewFuture Therapy",
    description,
    url: "/our-approach",
  },
};

export default function OurApproachPage() {
  return <ApproachExperience />;
}
