import OBR, { buildLabel } from "@owlbear-rodeo/sdk";

const ID = "com.heunithen.dummy-gpo/scene-clock";
const CLOCK_KEY = `${ID}/data`;
const CLOCK_FLAG_KEY = `${ID}/enabled`;
const LABEL_NAME = "GPO · Reloj de conflicto";
const ICON = `${import.meta.env.BASE_URL}icon.svg`;
export const CLOCK_POPOVER_ID = `${ID}/controls`;

export type ClockData = {
  filled: number;
  segments: number;
  risk: number;
};

export function readClock(item: any): ClockData | undefined {
  const value = item?.metadata?.[CLOCK_KEY] as ClockData | undefined;
  if (!value || !Number.isFinite(value.segments) || !Number.isFinite(value.filled) || !Number.isFinite(value.risk)) return undefined;
  const segments = Math.max(2, Math.min(24, Math.floor(value.segments)));
  return {
    segments,
    filled: Math.max(0, Math.min(Math.floor(value.filled), segments)),
    risk: Math.max(1, Math.min(3, Math.floor(value.risk))),
  };
}

function clockText(clock: ClockData): string {
  const marks = Array.from({ length: clock.segments }, (_, index) => index < clock.filled ? "●" : "○").join(" ");
  return `RELOJ  ${clock.filled}/${clock.segments}   ${marks}\nRIESGO  ${clock.risk}`;
}

async function renderClock(token: any, clock: ClockData) {
  const labels = await OBR.scene.items.getItems(
    (item: any) => item.attachedTo === token.id && item.name === LABEL_NAME
  );

  if (labels.length) {
    await OBR.scene.items.updateItems(labels, (items: any[]) => {
      items[0].text.plainText = clockText(clock);
      items[0].position = { x: token.position.x, y: token.position.y - 72 };
    });
    if (labels.length > 1) await OBR.scene.items.deleteItems(labels.slice(1).map((item: any) => item.id));
    return;
  }

  const label = buildLabel()
    .name(LABEL_NAME)
    .plainText(clockText(clock))
    .fontSize(16)
    .fontWeight(700)
    .textAlign("CENTER")
    .backgroundColor("#17151d")
    .backgroundOpacity(0.94)
    .cornerRadius(8)
    .padding(8)
    .position({ x: token.position.x, y: token.position.y - 72 })
    .attachedTo(token.id)
    .disableHit(true)
    .disableAttachmentBehavior(["ROTATION"])
    .layer("TEXT")
    .build();

  await OBR.scene.items.addItems([label]);
}

export async function updateClock(tokenId: string, change: (clock: ClockData) => ClockData) {
  const [token] = await OBR.scene.items.getItems([tokenId]);
  if (!token) return;
  const current = readClock(token);
  if (!current) return;

  const next = change(current);
  const segments = Math.max(2, Math.min(24, Math.floor(next.segments)));
  const normalized: ClockData = {
    segments,
    filled: Math.max(0, Math.min(Math.floor(next.filled), segments)),
    risk: Math.max(1, Math.min(3, Math.floor(next.risk))),
  };

  await OBR.scene.items.updateItems([tokenId], (draft: any[]) => {
    draft[0].metadata[CLOCK_KEY] = normalized;
  });
  const [updated] = await OBR.scene.items.getItems([tokenId]);
  if (updated) await renderClock(updated, normalized);
}

export async function removeClock(tokenId: string) {
  const [token] = await OBR.scene.items.getItems([tokenId]);
  if (!token) return;
  const labels = await OBR.scene.items.getItems(
    (item: any) => item.attachedTo === token.id && item.name === LABEL_NAME
  );
  if (labels.length) await OBR.scene.items.deleteItems(labels.map((item: any) => item.id));
  await OBR.scene.items.updateItems([token.id], (draft: any[]) => {
    delete draft[0].metadata[CLOCK_KEY];
    delete draft[0].metadata[CLOCK_FLAG_KEY];
  });
}

async function isNarrator(): Promise<boolean> {
  return (await OBR.player.getRole()) === "GM";
}

export function setupSceneClocks() {
  OBR.onReady(async () => {
    const characterFilter = { key: "layer", value: "CHARACTER" };
    const hasClockFilter = { key: ["metadata", CLOCK_FLAG_KEY], value: true };
    const noClockFilter = { key: ["metadata", CLOCK_FLAG_KEY], value: undefined };

    await OBR.contextMenu.create({
      id: `${ID}/create`,
      icons: [{
        icon: ICON,
        label: "Crear reloj GPO (2 segmentos)",
        filter: { every: [characterFilter, noClockFilter] },
      }],
      onClick: async ({ items }) => {
        if (!(await isNarrator())) return;
        for (const selected of items) {
          const [token] = await OBR.scene.items.getItems([selected.id]);
          if (!token || readClock(token)) continue;
          const initial: ClockData = { filled: 0, segments: 2, risk: 1 };
          await OBR.scene.items.updateItems([token.id], (draft: any[]) => {
            draft[0].metadata[CLOCK_KEY] = initial;
            draft[0].metadata[CLOCK_FLAG_KEY] = true;
          });
          const [updated] = await OBR.scene.items.getItems([token.id]);
          if (updated) await renderClock(updated, initial);
        }
      },
    });

    await OBR.contextMenu.create({
      id: `${ID}/open-controls`,
      icons: [{
        icon: ICON,
        label: "Abrir controles del reloj",
        filter: { every: [characterFilter, hasClockFilter] },
      }],
      onClick: async ({ items }, elementId) => {
        if (!(await isNarrator()) || !items.length) return;
        await OBR.popover.open({
          id: CLOCK_POPOVER_ID,
          url: `${window.location.origin}${import.meta.env.BASE_URL}?clockControls=1&tokenId=${encodeURIComponent(items[0].id)}`,
          width: 290,
          height: 310,
          anchorElementId: elementId,
          anchorOrigin: { horizontal: "RIGHT", vertical: "CENTER" },
          transformOrigin: { horizontal: "LEFT", vertical: "CENTER" },
          marginThreshold: 16,
        });
      },
    });

    await OBR.contextMenu.create({
      id: `${ID}/remove`,
      icons: [{
        icon: ICON,
        label: "Eliminar reloj GPO",
        filter: { every: [characterFilter, hasClockFilter] },
      }],
      onClick: async ({ items }) => {
        if (!(await isNarrator())) return;
        for (const selected of items) await removeClock(selected.id);
      },
    });

    const existing = (item: any) => item.layer === "CHARACTER" && readClock(item) !== undefined;
    OBR.scene.items.onChange(async (sceneItems) => {
      const tokens = sceneItems.filter((item: any) => existing(item));
      for (const token of tokens) {
        const clock = readClock(token);
        if (!clock) continue;
        const labels = sceneItems.filter((item: any) => item.attachedTo === token.id && item.name === LABEL_NAME);
        if (labels.length && (labels[0].position.x !== token.position.x || labels[0].position.y !== token.position.y - 72)) {
          await OBR.scene.items.updateItems([labels[0].id], (draft: any[]) => {
            draft[0].position = { x: token.position.x, y: token.position.y - 72 };
          });
        }
      }
    });
  });
}
