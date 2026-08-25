import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { Canvas } from "@react-three/fiber";
import { BattleScene } from "@/components/game/BattleScene";
import { battleStore, useBattleStore } from "@/lib/battle-store";
import { DRAGONS, getDragon } from "@/lib/dragons";
import { GOLEMS, getGolem } from "@/lib/golems";
import gameLogo from "@/assets/game-logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dragon vs Iron Golem — 3D Battle Arena" },
      {
        name: "description",
        content:
          "Fly a fire-breathing dragon in a 3D battle arena against the Iron Golem. Real-time combat AI, fire breath, boulders, and a battle log.",
      },
      { property: "og:title", content: "Dragon vs Iron Golem — 3D Battle Arena" },
      {
        property: "og:description",
        content:
          "Fly a fire-breathing dragon in a 3D battle arena against the Iron Golem. Unleash the chaos, fight for survival.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function HPBar({
  name,
  hp,
  max,
  color,
}: {
  name: string;
  hp: number;
  max: number;
  color: string;
}) {
  const pct = Math.max(0, (hp / max) * 100);
  return (
    <div className="w-56">
      <div className="mb-1 flex items-baseline justify-between text-xs font-semibold tracking-wide text-amber-100/90">
        <span>{name}</span>
        <span>
          {hp} / {max}
        </span>
      </div>
      <div className="h-3 overflow-hidden rounded-full border border-white/10 bg-black/50">
        <div
          className={`h-full rounded-full transition-all duration-300 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function Index() {
  const battle = useBattleStore();
  const species = getDragon(battle.speciesId);
  const golem = getGolem(battle.golemId);


  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0b0e1a] font-sans">
      <ClientOnly
        fallback={
          <div className="flex h-full items-center justify-center text-amber-100/70">
            Summoning the dragon…
          </div>
        }
      >
        <Canvas shadows camera={{ position: [0, 9, 21], fov: 55 }}>
          <BattleScene />
        </Canvas>
      </ClientOnly>

      {/* HUD */}
      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-5">
        <div>
          <h1 className="flex justify-center">
            <img
              src={gameLogo.url}
              alt="Dragon vs Iron Golem — Unleash the Chaos, Fight for Survival"
              className="h-24 w-auto drop-shadow-[0_4px_16px_rgba(255,120,0,0.35)] sm:h-28"
            />
          </h1>
          <div className="mt-2 flex items-start justify-between">
            <HPBar
              name={`${species.name} (${species.title})`}
              hp={battle.dragonHP}
              max={battle.dragonMaxHP}
              color={species.hudGradient}
            />
            <HPBar
              name={`${golem.name} (${golem.title})`}
              hp={battle.enemyHP}
              max={battle.enemyMaxHP}
              color={golem.hudGradient}
            />
          </div>

          {/* Dragon selector */}
          <div className="pointer-events-auto mt-3 flex justify-center gap-2">
            {DRAGONS.map((d) => {
              const active = d.id === battle.speciesId;
              return (
                <button
                  key={d.id}
                  onClick={() => battleStore.selectDragon(d.id, d.name)}
                  title={`${d.ability.name} — ${d.ability.desc}`}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm transition-all hover:scale-105 active:scale-95 ${
                    active
                      ? "border-amber-200/60 bg-black/70 text-amber-100 shadow-[0_0_14px_rgba(255,180,60,0.25)]"
                      : "border-white/10 bg-black/45 text-white/60 hover:text-white/90"
                  }`}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: d.swatch,
                      boxShadow: active ? `0 0 8px ${d.swatch}` : undefined,
                    }}
                  />
                  {d.name}
                </button>
              );
            })}
          </div>

          {/* Golem selector */}
          <div className="pointer-events-auto mt-2 flex justify-center gap-2">
            {GOLEMS.map((g) => {
              const active = g.id === battle.golemId;
              return (
                <button
                  key={g.id}
                  onClick={() => battleStore.selectGolem(g.id)}
                  title={`${g.ability.name} — ${g.ability.desc}`}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold backdrop-blur-sm transition-all hover:scale-105 active:scale-95 ${
                    active
                      ? "border-white/50 bg-black/70 text-white shadow-[0_0_14px_rgba(180,220,255,0.25)]"
                      : "border-white/10 bg-black/45 text-white/55 hover:text-white/90"
                  }`}
                >
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm"
                    style={{
                      backgroundColor: g.swatch,
                      boxShadow: active ? `0 0 8px ${g.swatch}` : undefined,
                    }}
                  />
                  {g.title}
                </button>
              );
            })}
          </div>

          {/* Signature abilities */}
          <div className="mt-2 flex justify-center gap-2">
            <div className="rounded-lg border border-amber-200/25 bg-black/55 px-3 py-1.5 text-[10px] backdrop-blur-sm">
              <span className="font-bold text-amber-200/90">
                R · {species.ability.name}
              </span>
              <span className="ml-1.5 text-amber-50/60">
                {species.ability.desc}
              </span>
            </div>
            <div className="rounded-lg border border-white/15 bg-black/55 px-3 py-1.5 text-[10px] backdrop-blur-sm">
              <span className="font-bold text-sky-200/90">
                {golem.ability.name}
              </span>
              <span className="ml-1.5 text-white/55">{golem.ability.desc}</span>
            </div>
          </div>
        </div>


        <div className="flex items-end justify-between gap-4">
          {/* Battle log */}
          <div className="w-80 rounded-lg border border-white/10 bg-black/55 p-3 backdrop-blur-sm">
            <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-amber-200/60">
              Battle Log
            </p>
            <ul className="space-y-0.5 text-xs text-amber-50/85">
              {battle.log.map((entry) => (
                <li key={entry.id}>• {entry.text}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-white/10 bg-black/55 px-4 py-2 text-[11px] text-amber-50/70 backdrop-blur-sm">
            Auto-forward flight •{" "}
            <span className="font-bold text-amber-200/80">W/S</span> dive/climb
            • <span className="font-bold text-amber-200/80">A/D</span> turn •{" "}
            <span className="font-bold text-amber-200/80">Q/E</span> roll •{" "}
            <span className="font-bold text-amber-200/80">F</span> breathe fire
          </div>
        </div>
      </div>

      {/* Winner overlay */}
      {battle.winner && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="rounded-2xl border border-amber-200/20 bg-[#151020] px-12 py-10 text-center shadow-2xl">
            <p className="font-serif text-4xl font-bold text-amber-200">
              {battle.winner === "dragon"
                ? `${species.name} Wins!`
                : "Golem Wins!"}
            </p>
            <p className="mt-2 text-sm text-white/60">
              {battle.winner === "dragon"
                ? "The arena smells of scorched stone."
                : "The dragon has fallen… this time."}
            </p>
            <button
              onClick={() => battleStore.restart()}
              className="mt-6 rounded-lg bg-gradient-to-r from-red-700 to-orange-600 px-8 py-3 font-semibold text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              Restart Battle
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
