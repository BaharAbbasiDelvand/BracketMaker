import React, { useEffect } from "react";
import { Crown, Medal, Trophy, X } from "lucide-react";
import "./leaderboard.css";

type Matchup = {
    a: string;
    b: string;
    id: number;
    winner?: string;
};

type Props = {
    seeds: string[];
    matchups: Matchup[];
    onClose: () => void;
};

type Standing = {
    name: string;
    wins: number;
    losses: number;
    played: number;
    winPct: number;
    rank: number;
};

const Leaderboard: React.FC<Props> = ({ seeds, matchups, onClose }) => {
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                onClose();
            }
        };

        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const computeStandings = (): Standing[] => {
        const players = Array.from(
            new Set(seeds.map((s) => s.trim()).filter((s) => s !== ""))
        );

        const wins: Record<string, number> = {};
        const played: Record<string, number> = {};
        players.forEach((p) => {
            wins[p] = 0;
            played[p] = 0;
        });

        matchups.forEach((m) => {
            if (!players.includes(m.a) || !players.includes(m.b)) {
                return;
            }

            played[m.a] += 1;
            played[m.b] += 1;

            if (m.winner && (m.winner === m.a || m.winner === m.b)) {
                wins[m.winner] += 1;
            }
        });

        const h2h: Record<string, number> = {};
        players.forEach((p) => {
            h2h[p] = 0;
        });

        const groups: Record<number, string[]> = {};
        players.forEach((p) => {
            if (!groups[wins[p]]) {
                groups[wins[p]] = [];
            }
            groups[wins[p]].push(p);
        });

        Object.values(groups).forEach((group) => {
            if (group.length < 2) {
                return;
            }

            matchups.forEach((m) => {
                if (
                    m.winner &&
                    group.includes(m.a) &&
                    group.includes(m.b)
                ) {
                    h2h[m.winner] += 1;
                }
            });
        });

        const sorted = [...players].sort((x, y) => {
            if (wins[y] !== wins[x]) {
                return wins[y] - wins[x];
            }
            if (h2h[y] !== h2h[x]) {
                return h2h[y] - h2h[x];
            }
            return x.localeCompare(y);
        });

        const standings: Standing[] = [];
        sorted.forEach((name, i) => {
            const tiedWithPrev =
                i > 0 &&
                wins[name] === wins[sorted[i - 1]] &&
                h2h[name] === h2h[sorted[i - 1]];

            const rank = tiedWithPrev ? standings[i - 1].rank : i + 1;

            standings.push({
                name,
                wins: wins[name],
                losses: played[name] - wins[name],
                played: played[name],
                winPct: played[name] ? wins[name] / played[name] : 0,
                rank,
            });
        });

        return standings;
    };

    const standings = computeStandings();

    if (standings.length === 0) {
        return null;
    }

    const topThree = standings.slice(0, 3);
    const podiumOrder = [topThree[1], topThree[0], topThree[2]]
        .map((entry, i) => ({ entry, place: i === 1 ? 0 : i === 0 ? 1 : 2 }))
        .filter((spot) => Boolean(spot.entry));

    const decided = matchups.filter((m) => m.winner).length;

    return (
        <div
            className="standings-overlay"
            role="presentation"
            onClick={onClose}
        >
            <div
                className="standings"
                role="dialog"
                aria-modal="true"
                aria-label="Final standings"
                onClick={(e) => e.stopPropagation()}
            >
                <button
                    type="button"
                    className="standings__close"
                    onClick={onClose}
                    aria-label="Close standings"
                >
                    <X size={18} strokeWidth={2.4} />
                </button>
                <div className="standings__head">
                <span className="standings__badge">
                    <Trophy size={20} strokeWidth={2.2} />
                </span>
                <h3 className="standings__title">Final standings</h3>
                <p className="standings__sub">
                    {decided} matchup{decided !== 1 ? "s" : ""} ·{" "}
                    {standings.length} contestant
                    {standings.length !== 1 ? "s" : ""}
                </p>
            </div>

            <div className="podium">
                {podiumOrder.map(({ entry, place }) => (
                    <div
                        key={entry.name}
                        className={`podium__spot podium__spot--p${place}`}
                    >
                        <span className="podium__medal">
                            {entry.rank === 1 ? (
                                <Crown size={20} strokeWidth={2.3} />
                            ) : (
                                <Medal size={18} strokeWidth={2.3} />
                            )}
                        </span>
                        <span className="podium__avatar">
                            {entry.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="podium__name" title={entry.name}>
                            {entry.name}
                        </span>
                        <span className="podium__record">
                            {entry.wins}–{entry.losses}
                        </span>
                        <div className="podium__block">
                            <span className="podium__place">{entry.rank}</span>
                        </div>
                    </div>
                ))}
            </div>

            <ol className="standings__list">
                {standings.map((entry) => (
                    <li
                        key={entry.name}
                        className={`st-row st-row--${
                            entry.rank <= 3 ? entry.rank : "rest"
                        }`}
                    >
                        <span className="st-row__rank">{entry.rank}</span>
                        <span className="st-row__name" title={entry.name}>
                            {entry.name}
                        </span>
                        <span className="st-row__bar">
                            <span
                                className="st-row__bar-fill"
                                style={{ width: `${entry.winPct * 100}%` }}
                            />
                        </span>
                        <span className="st-row__record">
                            {entry.wins}
                            <small>W</small> {entry.losses}
                            <small>L</small>
                        </span>
                        <span className="st-row__pct">
                            {Math.round(entry.winPct * 100)}%
                        </span>
                    </li>
                ))}
                </ol>
            </div>
        </div>
    );
};

export default Leaderboard;
