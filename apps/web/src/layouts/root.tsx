import type { ComponentChildren } from "preact";
import { useLocation } from "@thunderts/core/client";

const nav = [
  { href: "/", label: "Home" },
  { href: "/users", label: "Users" },
];

export default function RootLayout({ children }: { children: ComponentChildren }) {
  const { path } = useLocation();
  return (
    <div class="min-h-screen bg-zinc-950 text-zinc-100">
      <header class="border-b border-zinc-800">
        <nav class="mx-auto flex max-w-4xl items-center gap-6 px-6 py-4">
          <a href="/" class="text-lg font-bold text-thunder-400">
            ⚡ ThunderTS
          </a>
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              class={`text-sm ${path === item.href ? "text-white" : "text-zinc-400 hover:text-zinc-200"}`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </header>
      <main class="mx-auto max-w-4xl px-6 py-10">{children}</main>
    </div>
  );
}
