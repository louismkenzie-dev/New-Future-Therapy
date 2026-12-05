import { useEffect } from "react";
import { router } from "expo-router";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import Breathing from "@/components/Breathing";
import Logo from "@/components/Logo";
import { PaceArt, StepPager, StepsArt, TogetherArt, WelcomeArt, type Step } from "@/components/Onboarding";
import { Button } from "@/components/ui";
import { intro } from "@/lib/intro";

/* What people meet before they sign in: the programme, a page at a time,
   ending at Sign In. Nothing here sells anything or links to buying. */

function SignInArt() {
  return (
    <Breathing size={220}>
      <Animated.View entering={FadeIn.duration(900).delay(300).reduceMotion(ReduceMotion.System)}>
        <Logo scale={1.1} />
      </Animated.View>
    </Breathing>
  );
}

const steps: Step[] = [
  {
    eyebrow: "Couples Relationship Programme",
    title: "Growth Begins With Understanding",
    body: "A calm space to explore your relationship with compassion, curiosity and connection, guided by the therapists at NewFuture Therapy.",
    art: WelcomeArt,
  },
  {
    eyebrow: "How It Works",
    title: "One Small Step at a Time",
    body: "Each lesson is a short path of steps: something to watch, something to read, and something to reflect on. You only ever see one at a time.",
    art: StepsArt,
  },
  {
    eyebrow: "Yours and Shared",
    title: "Your Own Space, and a Space Together",
    body: "Each partner has a separate account. What you write stays private to you, unless you choose to share it. Whoever you are and however you love, you are welcome here.",
    art: TogetherArt,
  },
  {
    eyebrow: "No Pressure",
    title: "Move at a Pace That Feels Right",
    body: "There are no streaks to keep and no deadlines to meet. Take a breath, go gently, and come back whenever you are ready.",
    art: PaceArt,
  },
  {
    eyebrow: "Welcome",
    title: "Sign In to Begin",
    body: "Use the email address and password from your NewFuture Therapy account. Your place in the programme is kept for you.",
    art: SignInArt,
  },
];

export default function Welcome() {
  return (
    <StepPager
      steps={steps}
      actions={({ last, step, next }) =>
        last ? (
          <SignIn />
        ) : (
          <>
            <Button label={step === 0 ? "Begin" : "Continue"} onPress={next} />
            {step === 0 && (
              <Button
                label="I Already Have an Account"
                variant="quiet"
                arrow={false}
                onPress={() => router.push("/sign-in")}
              />
            )}
          </>
        )
      }
    />
  );
}

function SignIn() {
  useEffect(() => {
    intro.seen = true;
  }, []);
  return <Button label="Sign In" onPress={() => router.push("/sign-in")} />;
}
