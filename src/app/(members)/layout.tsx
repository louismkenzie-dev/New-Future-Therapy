import MemberNav from "@/components/course/MemberNav";
import AppShell from "@/components/course/AppShell";
import GetTheAppPrompt from "@/components/course/GetTheAppPrompt";

/* Member shell — navigation only. Auth and entitlement are checked in each
   page via the DAL (layouts do not re-run on every navigation). */
export default function MembersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AppShell />
      <MemberNav />
      {children}
      <GetTheAppPrompt />
    </>
  );
}
