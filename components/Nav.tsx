"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BallotBox, Chat, Bars } from "./Icons";

const TABS = [
  { href: "/", label: "Votează cu motiv", icon: BallotBox },
  { href: "/comentarii", label: "Cele mai amuzante comentarii", icon: Chat },
  { href: "/rezultate", label: "Rezultate", icon: Bars },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Navigare">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} className={"tab" + (active ? " active" : "")} aria-current={active ? "page" : undefined}>
            <Icon size={30} />
            <span className="display-sm">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
