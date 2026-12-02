import type { Metadata } from "next";
import LoginForm from "@/components/login-form";
import DiveBar from "@/components/pixel/dive-bar";
import Logo from "@/components/pixel/logo";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="title-screen">
      <DiveBar />
      <div className="title-content">
        <Logo />
        <LoginForm />
      </div>
    </main>
  );
}
