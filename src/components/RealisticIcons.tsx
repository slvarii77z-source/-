export interface RealisticIconProps {
  className?: string;
  active?: boolean;
}

/**
 * Realistic multi-layer 3D-shaded Olympic Barbell / Dumbbell icon
 * Charcoal/black iron plates, metallic steel grip, crimson locking collars & specular bevels.
 */
export function RealisticDumbbellIcon({
  className = "h-5 w-5",
  active = false,
}: RealisticIconProps) {
  const plateMain = active ? "#27272A" : "#18181B";
  const plateEdge = active ? "#52525B" : "#3F3F46";
  const barMetal = active ? "#E4E4E7" : "#D4D4D8";
  const redAccent = active ? "#EF4444" : "#DC2626";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      {/* Steel knurled shaft */}
      <rect x="9" y="14" width="14" height="4" rx="1.2" fill={barMetal} />
      <rect x="9" y="14.2" width="14" height="1.2" rx="0.6" fill="#FFFFFF" fillOpacity="0.65" />
      <path d="M13 14V18M15 14V18M17 14V18M19 14V18" stroke="#52525B" strokeWidth="0.9" />

      {/* Left outer & inner chamfered plates */}
      <rect x="2" y="10" width="3.2" height="12" rx="1.2" fill={plateMain} stroke={plateEdge} strokeWidth="0.8" />
      <rect x="5.4" y="7.5" width="3.8" height="17" rx="1.4" fill={plateMain} stroke={plateEdge} strokeWidth="0.9" />
      <line x1="6.4" y1="9" x2="6.4" y2="23" stroke="#A1A1AA" strokeOpacity="0.55" strokeWidth="0.8" strokeLinecap="round" />
      {/* Left crimson lock collar */}
      <rect x="9.3" y="11.5" width="2" height="9" rx="0.8" fill={redAccent} />
      <line x1="9.9" y1="12.5" x2="9.9" y2="19.5" stroke="#FCA5A5" strokeWidth="0.7" strokeLinecap="round" />

      {/* Right outer & inner chamfered plates */}
      <rect x="26.8" y="10" width="3.2" height="12" rx="1.2" fill={plateMain} stroke={plateEdge} strokeWidth="0.8" />
      <rect x="22.8" y="7.5" width="3.8" height="17" rx="1.4" fill={plateMain} stroke={plateEdge} strokeWidth="0.9" />
      <line x1="23.8" y1="9" x2="23.8" y2="23" stroke="#A1A1AA" strokeOpacity="0.55" strokeWidth="0.8" strokeLinecap="round" />
      {/* Right crimson lock collar */}
      <rect x="20.7" y="11.5" width="2" height="9" rx="0.8" fill={redAccent} />
      <line x1="21.3" y1="12.5" x2="21.3" y2="19.5" stroke="#FCA5A5" strokeWidth="0.7" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Realistic Ultimate Activity (النشاط المطلق) icon:
 * Sculpted dark obsidian shield/ring with roaring crimson flame & kinetic heartbeat surge.
 */
export function RealisticUltimateActivityIcon({
  className = "h-5 w-5",
  active = false,
}: RealisticIconProps) {
  const ringDark = active ? "#18181B" : "#09090B";
  const ringRim = active ? "#71717A" : "#3F3F46";
  const flameOuter = active ? "#EF4444" : "#DC2626";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      {/* Sculpted dark athletic disc */}
      <circle cx="16" cy="16.5" r="12.5" fill={ringDark} stroke={ringRim} strokeWidth="1.2" />
      <circle cx="16" cy="16.5" r="10.2" stroke="#27272A" strokeWidth="0.9" />

      {/* Sculpted athletic flame silhouette */}
      <path
        d="M16.4 5.5C16.4 5.5 22.8 10.6 22.8 16.4C22.8 20.5 19.8 23.8 16 23.8C12.2 23.8 9.2 20.7 9.2 16.8C9.2 14.1 10.8 11.7 12.1 10.3C12.1 12.1 13.1 13.1 13.1 13.1C13.1 10.2 14.7 7.4 16.4 5.5Z"
        fill={flameOuter}
      />
      {/* Hot inner ember core */}
      <path
        d="M16.2 11.8C16.2 11.8 19.3 14.5 19.3 17.5C19.3 19.7 17.8 21.4 16 21.4C14.2 21.4 12.7 19.7 12.7 17.6C12.7 15.8 14.3 13.5 16.2 11.8Z"
        fill="#FCA5A5"
        fillOpacity="0.9"
      />
      {/* Kinetic ECG pulse across the flame */}
      <path
        d="M7.5 17.2H11.8L13.7 13.8L16 20.2L18.2 15.1L19.8 17.2H24.5"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Realistic Meal Plate & Stainless Cutlery icon (أفضل الأكلات)
 */
export function RealisticMealPlateIcon({
  className = "h-5 w-5",
  active = false,
}: RealisticIconProps) {
  const plateOuter = active ? "#F4F4F5" : "#E4E4E7";
  const plateInner = active ? "#FFFFFF" : "#FAFAFA";
  const cutlery = active ? "#D4D4D8" : "#3F3F46";
  const accent = active ? "#EF4444" : "#DC2626";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      {/* Sculpted ceramic plate */}
      <circle cx="16" cy="16" r="10.5" fill={plateOuter} stroke="#18181B" strokeWidth="1.2" />
      <circle cx="16" cy="16" r="7.5" fill={plateInner} stroke="#A1A1AA" strokeWidth="0.8" />
      {/* Grilled protein cut + leaf garnish */}
      <path
        d="M11.8 15.5C11.8 13.2 13.9 11.8 16.6 12C19.2 12.2 20.4 14 20.1 16.2C19.8 18.4 17.8 19.6 15.2 19.3C12.9 19 11.8 17.4 11.8 15.5Z"
        fill="#18181B"
      />
      <path d="M13.5 14.3L17.8 17.4M15.4 13.4L18.8 15.9" stroke={accent} strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="13.5" cy="18.3" r="1.6" fill={accent} />

      {/* Left fork */}
      <path d="M4 6.5V12.5C4 13.6 4.8 14.4 5.8 14.5V25.5" stroke={cutlery} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M2.6 6.5V11M5.4 6.5V11M7.2 6.5V11" stroke={cutlery} strokeWidth="1.1" strokeLinecap="round" />
      <rect x="4.8" y="19.5" width="2" height="5.5" rx="0.8" fill={accent} />

      {/* Right chef knife */}
      <path d="M26.8 6.5C28.4 8.5 28.4 13.5 26.8 15.8V25.5" stroke={cutlery} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="25.8" y="18.8" width="2" height="6.2" rx="0.8" fill={accent} />
    </svg>
  );
}

/**
 * Realistic Completed Trophy / Championship Check Medal (التمارين المنجزة)
 */
export function RealisticCompletedTrophyIcon({
  className = "h-5 w-5",
  active = false,
}: RealisticIconProps) {
  const cupFill = active ? "#27272A" : "#18181B";
  const rim = active ? "#E4E4E7" : "#52525B";
  const red = active ? "#EF4444" : "#DC2626";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      {/* Trophy handles */}
      <path d="M9 8.5H5.5C5.5 13 7.2 15.2 9.8 15.6" stroke={rim} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M23 8.5H26.5C26.5 13 24.8 15.2 22.2 15.6" stroke={rim} strokeWidth="1.7" strokeLinecap="round" />
      {/* Metallic dark cup */}
      <path
        d="M9.5 6.5H22.5V13.8C22.5 17.6 19.6 20.5 16 20.5C12.4 20.5 9.5 17.6 9.5 13.8V6.5Z"
        fill={cupFill}
        stroke={rim}
        strokeWidth="1.1"
      />
      {/* Specular left shine */}
      <line x1="11.5" y1="8.2" x2="11.5" y2="14.2" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" strokeLinecap="round" />
      {/* Stem & pedestal */}
      <rect x="14.2" y="20.4" width="3.6" height="3.8" fill={cupFill} />
      <rect x="10.5" y="24" width="11" height="3" rx="1" fill={red} />
      {/* Bold crimson completion checkmark badge */}
      <circle cx="16" cy="13.2" r="4.3" fill={red} />
      <path d="M13.9 13.3L15.4 14.8L18.3 11.7" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Realistic Smart Gym Body Scale (بيانات الجسم)
 */
export function RealisticBodyScaleIcon({
  className = "h-5 w-5",
  active = false,
}: RealisticIconProps) {
  const body = active ? "#27272A" : "#18181B";
  const border = active ? "#A1A1AA" : "#3F3F46";
  const dialRed = active ? "#EF4444" : "#DC2626";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      {/* Tempered dark glass scale platform */}
      <rect x="4.5" y="4.5" width="23" height="23" rx="4.5" fill={body} stroke={border} strokeWidth="1.2" />
      {/* Metallic top highlight */}
      <path d="M8 6.3H24" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" strokeLinecap="round" />
      {/* Foot sensor pads */}
      <rect x="7.5" y="15.5" width="6.5" height="9" rx="2" fill="#3F3F46" />
      <rect x="18" y="15.5" width="6.5" height="9" rx="2" fill="#3F3F46" />
      {/* Dial window */}
      <rect x="10" y="7.5" width="12" height="5.5" rx="2.75" fill="#FAFAFA" stroke="#09090B" strokeWidth="0.9" />
      {/* Needle */}
      <path d="M16 12.2L18.3 8.8" stroke={dialRed} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="16" cy="12" r="1.1" fill="#09090B" />
    </svg>
  );
}

/**
 * Realistic Training Clipboard Plan (جدول اليوم)
 */
export function RealisticClipboardPlanIcon({
  className = "h-5 w-5",
  active = false,
}: RealisticIconProps) {
  const board = active ? "#27272A" : "#18181B";
  const red = active ? "#EF4444" : "#DC2626";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      {/* Clipboard backing */}
      <rect x="5.5" y="5.5" width="21" height="23" rx="3" fill={board} stroke="#52525B" strokeWidth="1.1" />
      {/* Paper sheet */}
      <rect x="8" y="8.5" width="16" height="17.5" rx="1.5" fill="#FAFAFA" />
      {/* Metallic clip */}
      <rect x="11.5" y="3.5" width="9" height="4.2" rx="1.4" fill={red} stroke="#09090B" strokeWidth="0.8" />
      {/* Checklist rows */}
      <path d="M10.3 13L11.5 14.2L13.6 11.9" stroke={red} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="15.2" y1="13.2" x2="21.5" y2="13.2" stroke="#18181B" strokeWidth="1.7" strokeLinecap="round" />

      <path d="M10.3 17.6L11.5 18.8L13.6 16.5" stroke={red} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="15.2" y1="17.8" x2="21.5" y2="17.8" stroke="#18181B" strokeWidth="1.7" strokeLinecap="round" />

      <circle cx="11.7" cy="22.3" r="1.3" stroke="#52525B" strokeWidth="1.2" />
      <line x1="15.2" y1="22.3" x2="20.2" y2="22.3" stroke="#71717A" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Realistic Athlete Profile Emblem (حسابي / حساب شخصي)
 */
export function RealisticAthleteAccountIcon({
  className = "h-5 w-5",
  active = false,
}: RealisticIconProps) {
  const ring = active ? "#EF4444" : "#DC2626";
  const body = active ? "#E4E4E7" : "#18181B";
  const bg = active ? "#18181B" : "#F4F4F5";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className={className}
    >
      <circle cx="16" cy="16" r="12.5" fill={bg} stroke={ring} strokeWidth="1.8" />
      {/* Sculpted head */}
      <circle cx="16" cy="11.8" r="4.1" fill={body} />
      {/* Athletic shoulders */}
      <path
        d="M8.5 24.5C9.5 20.1 12.4 18 16 18C19.6 18 22.5 20.1 23.5 24.5"
        fill={body}
      />
      {/* Red athletic collar stripe */}
      <path d="M13.5 18.5L16 20.6L18.5 18.5" stroke={ring} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
