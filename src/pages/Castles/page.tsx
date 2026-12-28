import { Button, Tab, Tabs, TextField, Tooltip } from "@mui/material";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useState } from "react";

interface Castle {
  index: number;
  block_x: number;
  block_y: number;
  captured: string;
  faction: string;
  account: string;
  relative_strength: number;
  commanders: number;
  adjacent_castle_indices: number[];
  flags?: { UnderAttack?: boolean };
}

interface CastleResponse {
  data: Castle[];
  meta: { last_update: string };
}

const apiUrl = "https://price-check-server.ted888848.workers.dev/poe2-endgame-castles";

const width = 1000;
const height = 620;
const padding = 48;
const rotation = -51;
const radians = (Math.abs(rotation) * Math.PI) / 180;
const mapWidth = width - padding * 2;
const mapHeight = height - padding * 2;
const rotatedScale = Math.min(
  height / (mapWidth * Math.cos(radians) + mapHeight * Math.sin(radians)),
  height / (mapWidth * Math.sin(radians) + mapHeight * Math.cos(radians)),
);
const factionColors: Record<string, string> = {
  Ezomyte: "#60a5fa",
  Karui: "#4ade80",
  Maraketh: "#fb923c",
  Vaal: "#f87171",
};
const fullPowerByCastleCount = [
  [10, 8_285_714],
  [20, 4_000_000],
  [30, 1_000_000],
  [40, 700_000],
  [50, 400_000],
  [60, 300_000],
] as const;

function estimateFullPower(castleCount: number) {
  if (castleCount <= fullPowerByCastleCount[0][0]) return fullPowerByCastleCount[0][1];
  const last = fullPowerByCastleCount[fullPowerByCastleCount.length - 1];
  if (castleCount >= last[0]) return last[1];

  for (let index = 1; index < fullPowerByCastleCount.length; index += 1) {
    const [upperCount, upperPower] = fullPowerByCastleCount[index];
    const [lowerCount, lowerPower] = fullPowerByCastleCount[index - 1];
    if (castleCount <= upperCount) {
      const progress = (castleCount - lowerCount) / (upperCount - lowerCount);
      return lowerPower + (upperPower - lowerPower) * progress;
    }
  }

  return last[1];
}

function calculatePossiblePower(castle: Castle, factionCastleCount: number) {
  const relativeStrength = Math.max(0, Math.min(1, castle.relative_strength));
  const powerRatio = 0.1 + relativeStrength * 0.9;
  return Math.round(estimateFullPower(factionCastleCount) * powerRatio);
}

function strengthSectorPath(cx: number, cy: number, radius: number, strength: number) {
  const progress = Math.max(0, Math.min(1, strength));
  if (progress <= 0) return "";
  if (progress >= 1) return "";

  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + progress * Math.PI * 2;
  const startX = cx + Math.cos(startAngle) * radius;
  const startY = cy + Math.sin(startAngle) * radius;
  const endX = cx + Math.cos(endAngle) * radius;
  const endY = cy + Math.sin(endAngle) * radius;
  const largeArc = progress > 0.5 ? 1 : 0;

  return `M ${cx} ${cy} L ${startX} ${startY} A ${radius} ${radius} 0 ${largeArc} 1 ${endX} ${endY} Z`;
}

function coordinates(x: number, y: number, bounds: { minX: number; maxX: number; minY: number; maxY: number }) {
  return {
    x: Math.round((padding + ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * (width - padding * 2)) * 10) / 10,
    y: Math.round((padding + ((bounds.maxY - y) / (bounds.maxY - bounds.minY)) * (height - padding * 2)) * 10) / 10,
  };
}

function capturedLabel(value: string) {
  return new Intl.DateTimeFormat("zh-TW", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Taipei",
  }).format(new Date(value));
}

function durationLabel(hours: number) {
  const roundedHours = Math.ceil(hours);
  const days = Math.floor(roundedHours / 24);
  const remainingHours = roundedHours % 24;
  if (days === 0) return `${remainingHours} 小時`;
  if (remainingHours === 0) return `${days} 天`;
  return `${days} 天 ${remainingHours} 小時`;
}

function estimatedArrivalLabel(hours: number) {
  const seconds = Math.ceil(hours * 60 * 60);
  const arrival = new Date(Date.now() + seconds * 1000);

  return new Intl.DateTimeFormat("zh-TW", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Taipei",
  }).format(arrival);
}

export function Castles() {
  const [query, setQuery] = useState("");
  const [powerThresholdInput, setPowerThresholdInput] = useState("");
  const [showActualPosition, setShowActualPosition] = useState(false);
  const [selectedCastleIndex, setSelectedCastleIndex] = useState<number | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<string | null>(null);
  const [hoveredCastleIndex, setHoveredCastleIndex] = useState<number | null>(null);
  const [hoveredAccount, setHoveredAccount] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<"recent" | "players">("recent");
  const {
    data: castleData,
    isPending,
    isError,
    error,
    refetch: refetchCastleData,
  } = useQuery({
    queryKey: ["endgame-castles"],
    queryFn: async () => (await axios.get<CastleResponse>(apiUrl)).data,
  });

  if (isPending) {
    return <p className="p-6 text-gray-300">正在載入城堡資料…</p>;
  }

  if (isError || !castleData) {
    return (
      <section className="space-y-2 p-6">
        <h1 className="text-2xl font-bold">無法載入城堡資料</h1>
        <p className="text-gray-400">{error instanceof Error ? error.message : "請稍後再試。"}</p>
      </section>
    );
  }

  const castles = castleData.data;
  const bounds = {
    minX: Math.min(...castles.map((castle) => castle.block_x)),
    maxX: Math.max(...castles.map((castle) => castle.block_x)),
    minY: Math.min(...castles.map((castle) => castle.block_y)),
    maxY: Math.max(...castles.map((castle) => castle.block_y)),
  };
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingIndices = new Set(
    normalizedQuery
      ? castles
          .filter((castle) =>
            [
              castle.index,
              castle.block_x,
              castle.block_y,
              castle.faction,
              castle.account,
              castle.commanders,
              castle.relative_strength,
              castle.captured,
            ]
              .join(" ")
              .toLocaleLowerCase()
              .includes(normalizedQuery),
          )
          .map((castle) => castle.index)
      : [],
  );
  const castlesByIndex = new Map(castles.map((castle) => [castle.index, castle]));
  const recentCastles = [...castles].sort((first, second) => new Date(second.captured).getTime() - new Date(first.captured).getTime());
  const factionCounts = castles.reduce<Record<string, number>>((counts, castle) => {
    counts[castle.faction] = (counts[castle.faction] ?? 0) + 1;
    return counts;
  }, {});
  const parsedPowerThreshold = Number(powerThresholdInput);
  const powerThreshold =
    powerThresholdInput.trim() && Number.isFinite(parsedPowerThreshold) && parsedPowerThreshold >= 0
      ? parsedPowerThreshold * 10_000
      : null;
  const belowPowerThresholdIndices = new Set(
    powerThreshold === null
      ? []
      : castles
          .filter((castle) => calculatePossiblePower(castle, factionCounts[castle.faction] ?? 0) < powerThreshold)
          .map((castle) => castle.index),
  );
  const playerCastleCounts = castles.reduce<Record<string, number>>((counts, castle) => {
    counts[castle.account] = (counts[castle.account] ?? 0) + 1;
    return counts;
  }, {});
  const playersByCastleCount = Object.entries(playerCastleCounts).sort(
    ([firstAccount, firstCount], [secondAccount, secondCount]) => secondCount - firstCount || firstAccount.localeCompare(secondAccount),
  );
  const hasHoveredHighlight = hoveredCastleIndex !== null || hoveredAccount !== null;
  const hasLockedHighlight = selectedCastleIndex !== null || selectedAccount !== null;
  const hasManualHighlight = hasHoveredHighlight || hasLockedHighlight;

  function changeSidebarTab(value: "recent" | "players") {
    setSidebarTab(value);
    setSelectedCastleIndex(null);
    setSelectedAccount(null);
    setHoveredCastleIndex(null);
    setHoveredAccount(null);
  }

  return (
    <section className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-sm text-gray-400">Path of Exile 2</p>
          <h1 className="text-3xl font-bold">瓦爾克拉斯征服者・城堡地圖</h1>
          <p className="mt-2 text-sm text-gray-400">共 {castles.length} 座城堡，搜尋後會高亮符合項目。</p>
        </div>
        <div className="center gap-4">
          <p className="text-sm text-gray-400">資料更新：{capturedLabel(castleData.meta.last_update)}</p>
          <Button size="small" variant="contained" onClick={() => refetchCastleData()} disabled={isPending}>
            更新資料
          </Button>
        </div>
      </header>

      <div className="flex flex-col items-start gap-4 lg:flex-row">
        <div className="min-w-0 flex-1 overflow-hidden rounded-xl border border-gray-700 bg-gray-900">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-gray-700 px-4 py-3 text-sm">
            {Object.entries(factionColors).map(([faction, color]) => (
              <span key={faction} className="flex items-center gap-2">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
                {faction} <span className="font-semibold text-gray-100">{factionCounts[faction] ?? 0}</span>
              </span>
            ))}
            <span className="text-gray-400">線條代表相鄰城堡</span>
            <TextField
              size="small"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜尋編號、陣營、玩家、座標…"
              slotProps={{ htmlInput: { "aria-label": "搜尋城堡資訊" } }}
              sx={{ minWidth: 260, ml: "auto" }}
            />
            <TextField
              size="small"
              type="number"
              value={powerThresholdInput}
              onChange={(event) => setPowerThresholdInput(event.target.value)}
              placeholder="目前戰力（萬）"
              slotProps={{ htmlInput: { "aria-label": "目前戰力（萬）", min: 0, step: 1 } }}
              sx={{ width: 150 }}
            />
            {normalizedQuery && <span className="whitespace-nowrap text-gray-300">符合 {matchingIndices.size} 座</span>}
            <Button
              size="small"
              variant={showActualPosition ? "contained" : "outlined"}
              aria-pressed={showActualPosition}
              onClick={() => setShowActualPosition((current) => !current)}
            >
              輿圖位置參考模式
            </Button>
          </div>
          <div className="overflow-auto p-3">
            <svg
              className="mx-auto block max-w-full min-w-[680px]"
              viewBox={showActualPosition ? `${(width - height) / 2} 0 ${height} ${height}` : `0 0 ${width} ${height}`}
              role="img"
              aria-label="依 X、Y 座標排列的聯盟城堡地圖"
            >
              <g
                transform={
                  showActualPosition
                    ? `translate(${width / 2} ${height / 2}) scale(${rotatedScale}) rotate(${rotation}) translate(${-width / 2} ${-height / 2})`
                    : undefined
                }
              >
                <defs>
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ffffff" strokeOpacity="0.045" />
                  </pattern>
                </defs>
                <rect width={width} height={height} fill="url(#grid)" />
                {castles.flatMap((castle) =>
                  castle.adjacent_castle_indices.flatMap((index) => {
                    if (index <= castle.index) return [];
                    const neighbor = castlesByIndex.get(index);
                    if (!neighbor) return [];
                    const from = coordinates(castle.block_x, castle.block_y, bounds);
                    const to = coordinates(neighbor.block_x, neighbor.block_y, bounds);
                    return (
                      <line
                        key={`${castle.index}-${index}`}
                        x1={from.x}
                        y1={from.y}
                        x2={to.x}
                        y2={to.y}
                        stroke="#94a3b8"
                        strokeOpacity="0.2"
                        strokeWidth="1.5"
                      />
                    );
                  }),
                )}
                {castles.map((castle) => {
                  const point = coordinates(castle.block_x, castle.block_y, bounds);
                  const color = factionColors[castle.faction] ?? "#9ca3af";
                  const highlighted =
                    selectedCastleIndex === castle.index ||
                    selectedAccount === castle.account ||
                    hoveredCastleIndex === castle.index ||
                    hoveredAccount === castle.account;
                  const searchHighlighted = !hasManualHighlight && matchingIndices.has(castle.index);
                  const belowPowerThreshold = belowPowerThresholdIndices.has(castle.index);
                  const searchDimmed =
                    !hasManualHighlight &&
                    normalizedQuery &&
                    !matchingIndices.has(castle.index) &&
                    !belowPowerThreshold;
                  const underAttack = castle.flags?.UnderAttack === true;
                  const relativeStrength = Math.max(0, Math.min(1, castle.relative_strength));
                  const powerRatio = 0.1 + relativeStrength * 0.9;
                  const factionFullPower = estimateFullPower(factionCounts[castle.faction] ?? 0);
                  const possiblePower = calculatePossiblePower(castle, factionCounts[castle.faction] ?? 0);
                  const adjacentEnemyCastles = castle.adjacent_castle_indices
                    .map((index) => castlesByIndex.get(index))
                    .filter((neighbor): neighbor is Castle => neighbor !== undefined && neighbor.faction !== castle.faction);
                  const adjacentEnemyCommanders = adjacentEnemyCastles.reduce((total, enemyCastle) => total + enemyCastle.commanders, 0);
                  const commanderDifference = castle.commanders - adjacentEnemyCommanders;
                  const commanderAdvantage = Math.max(commanderDifference, 0);
                  const hourlyChangePercent = 0.5 - adjacentEnemyCastles.length + commanderAdvantage * 0.05;
                  const hoursToEndpoint =
                    hourlyChangePercent > 0
                      ? ((1 - relativeStrength) * 100) / hourlyChangePercent
                      : hourlyChangePercent < 0
                        ? (relativeStrength * 100) / Math.abs(hourlyChangePercent)
                        : null;
                  const endpointLabel =
                    hourlyChangePercent > 0
                      ? relativeStrength >= 1
                        ? "已達 100%"
                        : `到 100% 約 ${durationLabel(hoursToEndpoint ?? 0)}`
                      : hourlyChangePercent < 0
                        ? relativeStrength <= 0
                          ? "已達 0%"
                          : `到 0% 約 ${durationLabel(hoursToEndpoint ?? 0)}`
                        : "淨變化為 0%，維持目前實力";
                  const hasFutureEndpoint = (hourlyChangePercent > 0 && relativeStrength < 1) || (hourlyChangePercent < 0 && relativeStrength > 0);
                  return (
                    <Tooltip
                      key={castle.index}
                      placement="right"
                      enterDelay={0}
                      enterNextDelay={0}
                      leaveDelay={0}
                      title={
                        <div className="space-y-1 py-1 text-sm">
                          <strong className="block text-base">城堡 #{castle.index}</strong>
                          <div>
                            座標：({castle.block_x}, {castle.block_y})
                          </div>
                          <div>陣營：{castle.faction}</div>
                          {underAttack && <div className="font-bold text-red-300">遭受攻擊</div>}
                          <div>佔領者：{castle.account}</div>
                          <div>指揮官：{castle.commanders}</div>
                          <div>相對實力：{(castle.relative_strength * 100).toFixed(1)}%</div>
                          <div>戰力倍率：{(powerRatio * 100).toFixed(1)}%</div>
                          <div>可能戰力：{possiblePower.toLocaleString("en-US")}</div>
                          <div>Full Power：{Math.round(factionFullPower).toLocaleString("en-US")}</div>
                          <div>相鄰敵方城堡：{adjacentEnemyCastles.length}</div>
                          <div>
                            指揮官差距：{commanderDifference > 0 ? "+" : ""}
                            {commanderDifference}
                          </div>
                          <div>
                            每小時變化：{hourlyChangePercent >= 0 ? "+" : ""}
                            {hourlyChangePercent.toFixed(2)}%
                          </div>
                          <div>{endpointLabel}</div>
                          {hasFutureEndpoint && hoursToEndpoint !== null && <div>預計到達時間：{estimatedArrivalLabel(hoursToEndpoint)}</div>}
                          <div>佔領時間：{capturedLabel(castle.captured)}</div>
                        </div>
                      }
                      slotProps={{ tooltip: { sx: { maxWidth: 320, p: 1.5 } } }}
                    >
                      <g
                        className="cursor-help outline-none"
                        onClick={() => {
                          setSelectedAccount(null);
                          setHoveredAccount(null);
                          setSelectedCastleIndex((current) => (current === castle.index ? null : castle.index));
                        }}
                        onMouseEnter={() => {
                          setHoveredAccount(null);
                          setHoveredCastleIndex(castle.index);
                        }}
                        onMouseLeave={() => setHoveredCastleIndex(null)}
                        onFocus={() => setHoveredCastleIndex(castle.index)}
                        onBlur={() => setHoveredCastleIndex(null)}
                        tabIndex={0}
                        role="button"
                        aria-label={`城堡 ${castle.index}，${castle.faction}，${castle.account}`}
                      >
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r={highlighted ? 20 : belowPowerThreshold ? 17 : searchHighlighted ? 17 : 12}
                          fill={color}
                          fillOpacity={
                            searchDimmed
                              ? 0.08
                              : highlighted
                                ? 0.55
                                : belowPowerThreshold || searchHighlighted
                                  ? 0.5
                                  : 0.28
                          }
                          stroke={underAttack ? "#ef4444" : undefined}
                          strokeWidth={underAttack ? 2 : undefined}
                          className="transition-all duration-100"
                        />
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="7"
                          fill={color}
                          fillOpacity="0.2"
                          stroke="#111827"
                          strokeWidth="2"
                          opacity={searchDimmed ? 0.25 : 1}
                          className="transition-all duration-100"
                        />
                        {relativeStrength >= 1 ? (
                          <circle
                            cx={point.x}
                            cy={point.y}
                            r="7"
                            fill={color}
                            opacity={searchDimmed ? 0.25 : 1}
                          />
                        ) : (
                          <path
                            d={strengthSectorPath(point.x, point.y, 7, relativeStrength)}
                            fill={color}
                            opacity={searchDimmed ? 0.25 : 1}
                          />
                        )}
                      </g>
                    </Tooltip>
                  );
                })}
              </g>
            </svg>
          </div>
        </div>
        <aside className="flex h-[calc(100vh-9rem)] max-h-[calc(100vh-9rem)] min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-xl border border-gray-700 bg-gray-900 lg:sticky lg:top-4 lg:w-72">
          <Tabs
            value={sidebarTab}
            onChange={(_, value: "recent" | "players") => changeSidebarTab(value)}
            variant="fullWidth"
            aria-label="城堡側欄檢視方式"
            sx={{ flexShrink: 0, borderBottom: 1, borderColor: "divider" }}
          >
            <Tab value="recent" label="最近佔領" />
            <Tab value="players" label="玩家統計" />
          </Tabs>
          <p className="shrink-0 px-4 py-2 text-xs text-gray-400">
            {sidebarTab === "recent" ? "依佔領時間由新到舊排列" : `共 ${playersByCastleCount.length} 位玩家`}
          </p>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {sidebarTab === "recent"
              ? recentCastles.map((castle) => {
                  const highlighted =
                    selectedCastleIndex === castle.index ||
                    selectedAccount === castle.account ||
                    hoveredCastleIndex === castle.index ||
                    hoveredAccount === castle.account;
                  const color = factionColors[castle.faction] ?? "#9ca3af";

                  return (
                    <button
                      key={castle.index}
                      type="button"
                      aria-pressed={selectedCastleIndex === castle.index}
                      onClick={() => {
                        setSelectedAccount(null);
                        setSelectedCastleIndex((current) => (current === castle.index ? null : castle.index));
                      }}
                      onMouseEnter={() => {
                        setHoveredAccount(null);
                        setHoveredCastleIndex(castle.index);
                      }}
                      onMouseLeave={() => setHoveredCastleIndex(null)}
                      onFocus={() => setHoveredCastleIndex(castle.index)}
                      onBlur={() => setHoveredCastleIndex(null)}
                      className={`flex w-full flex-col gap-1 border-b border-gray-800 px-4 py-3 text-left transition-colors hover:bg-gray-800 focus-visible:bg-gray-800 focus-visible:outline-none ${
                        highlighted ? "bg-gray-800" : ""
                      }`}
                    >
                      <span className="flex items-center gap-2 text-sm font-semibold text-gray-100">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                        城堡 #{castle.index}
                        <span className="ml-auto text-xs font-normal text-gray-400">{castle.faction}</span>
                      </span>
                      <span className="truncate pl-[18px] text-xs text-gray-300">{castle.account}</span>
                      <time className="pl-[18px] text-xs text-gray-500" dateTime={castle.captured}>
                        {capturedLabel(castle.captured)}
                      </time>
                    </button>
                  );
                })
              : playersByCastleCount.map(([account, castleCount]) => {
                  const highlighted = selectedAccount === account || hoveredAccount === account;
                  const playerFaction = castles.find((castle) => castle.account === account)?.faction;
                  const color = playerFaction ? (factionColors[playerFaction] ?? "#9ca3af") : "#9ca3af";

                  return (
                    <button
                      key={account}
                      type="button"
                      aria-pressed={selectedAccount === account}
                      onClick={() => {
                        setSelectedCastleIndex(null);
                        setSelectedAccount((current) => (current === account ? null : account));
                      }}
                      onMouseEnter={() => {
                        setHoveredCastleIndex(null);
                        setHoveredAccount(account);
                      }}
                      onMouseLeave={() => setHoveredAccount(null)}
                      onFocus={() => setHoveredAccount(account)}
                      onBlur={() => setHoveredAccount(null)}
                      className={`flex w-full items-center gap-2 border-b border-gray-800 px-4 py-3 text-left transition-colors hover:bg-gray-800 focus-visible:bg-gray-800 focus-visible:outline-none ${
                        highlighted ? "bg-gray-800" : ""
                      }`}
                    >
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                      <span className="min-w-0 flex-1 truncate text-sm text-gray-100">{account}</span>
                      <span className="rounded-full bg-gray-700 px-2 py-0.5 text-xs font-semibold text-gray-100">{castleCount}</span>
                    </button>
                  );
                })}
          </div>
        </aside>
      </div>
    </section>
  );
}
