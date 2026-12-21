import { countyName } from "@/lib/counties";
import { plural } from "@/lib/format";

/** Explains how a tie for most votes was decided ("Egalitate între Cluj și Iași…"). */
export default function TieNote({
  eliminated,
  counties,
  how,
  votes,
  laughs,
}: {
  eliminated: string;
  counties: string[];
  how: "laughs" | "first" | null;
  votes: number | null;
  laughs: number | null;
}) {
  const names = counties.map(countyName);
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} și ${names[names.length - 1]}` : names[0];
  const out = countyName(eliminated);
  const v = plural(votes ?? 0, "vot", "voturi");
  return (
    <p className="tie-note">
      ⚖️ <b>Egalitate</b> între {list}, cu {v} fiecare.{" "}
      {how === "laughs" ? (
        <>A ieșit <b>{out}</b>, pentru că avea cel mai amuzant motiv ({laughs ?? 0} 😆).</>
      ) : (
        <>Niciun motiv nu a fost mai amuzant decât celelalte, așa că a ieșit <b>{out}</b>, care a ajuns primul la {v}.</>
      )}
    </p>
  );
}
