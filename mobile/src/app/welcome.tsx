import { useEffect, useState } from "react";
import { router } from "expo-router";
import Animated, { FadeIn, ReduceMotion } from "react-native-reanimated";
import Breathing from "@/components/Breathing";
import Logo from "@/components/Logo";
import { PaceArt, StepPager, StepsArt, TogetherArt, WelcomeArt, type Step } from "@/components/Onboarding";
import { Button } from "@/components/ui";
import { getSignupsOpen } from "@/lib/api";
import { intro } from "@/lib/intro";

/* What people meet before they sign in: the programme, a page at a time,
   ending at Sign In (and Create an account while sign-ups are open).
   Nothing here sells anything or links to buying. */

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
    title: "Growth begins with understanding",
    body: "A calm space to explore your relationship with compassion, curiosity and connection, guided by the therapists at NewFuture Therapy.",
    art: WelcomeArt,
  },
  {
    eyebrow: "How it works",
    title: "One small step at a time",
    body: "Each lesson is a short path of steps: something to watch, something to read, and something to reflect on. You only ever see one at a time.",
    art: StepsArt,
  },
  {
    eyebrow: "Yours and shared",
    title: "Your own space, and a space together",
    body: "Each partner has a separate account. What you write stays private to you, unless you choose to share it. Whoever you are and however you love, you are welcome here.",
    art: TogetherArt,
  },
  {
    eyebrow: "No pressure",
    title: "Move at a pace that feels right",
    body: "There are no streaks to keep and no deadlines to meet. Take a breath, go gently, and come back whenever you are ready.",
    art: PaceArt,
  },
  {
    eyebrow: "Welcome",
    title: "Sign in to begin",
    body: "Sign in with your NewFuture Therapy account, the same one you use on our website. Your place in the programme is kept for you.",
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
                label="I already have an account"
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
  const [signupsOpen, setSignupsOpen] = useState(false);
  useEffect(() => {
    intro.seen = true;
    void getSignupsOpen().then(setSignupsOpen);
  }, []);
  return (
    <>
      <Button label="Sign in" onPress={() => router.push("/sign-in")} />
      {signupsOpen && (
        <Button label="Create an account" variant="quiet" arrow={false} onPress={() => router.push("/create-account")} />
      )}
    </>
  );
}
