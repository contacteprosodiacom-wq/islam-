import {
  useState,
  useRef,
  type PointerEvent,
  type KeyboardEvent,
} from 'react';

interface AudioProgressBarProps {
  currentTime: number;
  duration: number;
  bufferedTime?: number;
  isLoading?: boolean;
  isPlaying?: boolean;
  compact?: boolean;
  ariaLabel?: string;
  onChange: (time: number) => void;
  formatTime: (secs: number) => string;
}

export default function AudioProgressBar({
  currentTime,
  duration,
  bufferedTime = 0,
  isLoading = false,
  isPlaying = false,
  compact = false,
  ariaLabel = 'Barre de progression audio',
  onChange,
  formatTime,
}: AudioProgressBarProps) {
  const [hoverPercent, setHoverPercent] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragTime, setDragTime] = useState<number | null>(null);
  const [showRemaining, setShowRemaining] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const totalDuration =
    Number.isFinite(duration) && duration > 0 ? duration : 0;
  const safeCurrentTime =
    Number.isFinite(currentTime) && currentTime > 0
      ? Math.min(currentTime, totalDuration || currentTime)
      : 0;
  const safeBufferedTime =
    Number.isFinite(bufferedTime) && bufferedTime > 0
      ? Math.min(bufferedTime, totalDuration || bufferedTime)
      : 0;

  const displayedTime =
    isDragging && dragTime !== null ? dragTime : safeCurrentTime;
  const progressPercent =
    totalDuration > 0
      ? Math.max(0, Math.min(100, (displayedTime / totalDuration) * 100))
      : 0;
  const bufferedPercent =
    totalDuration > 0
      ? Math.max(
          progressPercent,
          Math.min(100, (safeBufferedTime / totalDuration) * 100),
        )
      : 0;

  const remainingTime = Math.max(0, totalDuration - displayedTime);

  const getRatioFromClientX = (clientX: number): number => {
    if (!trackRef.current) return 0;
    const rect = trackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (totalDuration <= 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const ratio = getRatioFromClientX(e.clientX);
    const nextTime = ratio * totalDuration;
    setIsDragging(true);
    setDragTime(nextTime);
    setHoverPercent(ratio * 100);
    onChange(nextTime);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (totalDuration <= 0) return;
    const ratio = getRatioFromClientX(e.clientX);
    setHoverPercent(ratio * 100);
    if (isDragging) {
      const nextTime = ratio * totalDuration;
      setDragTime(nextTime);
      onChange(nextTime);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (totalDuration > 0) {
      const ratio = getRatioFromClientX(e.clientX);
      const nextTime = ratio * totalDuration;
      onChange(nextTime);
    }
    setIsDragging(false);
    setDragTime(null);
  };

  const handlePointerLeave = () => {
    if (!isDragging) {
      setHoverPercent(null);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (totalDuration <= 0) return;
    let targetTime: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      targetTime = Math.min(totalDuration, safeCurrentTime + 5);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      targetTime = Math.max(0, safeCurrentTime - 5);
    } else if (e.key === 'PageUp') {
      targetTime = Math.min(totalDuration, safeCurrentTime + 15);
    } else if (e.key === 'PageDown') {
      targetTime = Math.max(0, safeCurrentTime - 15);
    } else if (e.key === 'Home') {
      targetTime = 0;
    } else if (e.key === 'End') {
      targetTime = totalDuration;
    }

    if (targetTime !== null) {
      e.preventDefault();
      onChange(targetTime);
    }
  };

  const previewPercent =
    isDragging
      ? progressPercent
      : hoverPercent !== null
        ? hoverPercent
        : null;
  const previewTime =
    previewPercent !== null && totalDuration > 0
      ? (previewPercent / 100) * totalDuration
      : null;
  const clampedTooltipPercent =
    previewPercent !== null
      ? Math.max(8, Math.min(92, previewPercent))
      : 0;

  return (
    <div className="w-full flex flex-col gap-1 select-none" dir="ltr">
      {!compact && (
        <div className="w-full flex items-center justify-between text-[11px] font-mono tabular-nums">
          <span className="text-gold-light font-bold drop-shadow-sm">
            {formatTime(displayedTime)}
          </span>
          <button
            type="button"
            onClick={() => setShowRemaining((prev) => !prev)}
            disabled={totalDuration === 0}
            className="text-stone-400 hover:text-gold-light transition-colors cursor-pointer disabled:cursor-default"
            title={showRemaining ? 'Afficher la durée totale' : 'Afficher le temps restant'}
          >
            {showRemaining && totalDuration > 0
              ? `-${formatTime(remainingTime)}`
              : formatTime(totalDuration)}
          </button>
        </div>
      )}

      {/* Interactive Pointer & Keyboard Scrubber */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={totalDuration > 0 ? 0 : -1}
        aria-label={ariaLabel}
        aria-valuemin={0}
        aria-valuemax={Math.round(totalDuration)}
        aria-valuenow={Math.round(displayedTime)}
        aria-valuetext={`${formatTime(displayedTime)} / ${formatTime(totalDuration)}`}
        aria-disabled={totalDuration === 0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        className={`relative w-full ${
          compact ? 'h-4' : 'h-6'
        } flex items-center group touch-none focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-main/70 rounded-full ${
          totalDuration > 0 ? 'cursor-pointer' : 'cursor-not-allowed opacity-70'
        }`}
      >
        {/* Visual Track Container */}
        <div
          className={`relative w-full rounded-full bg-white/15 overflow-visible transition-all duration-150 ${
            compact
              ? 'h-1.5 group-hover:h-2'
              : isDragging
                ? 'h-2.5'
                : 'h-1.5 group-hover:h-2'
          }`}
        >
          {/* Loading shimmer when metadata is still fetching */}
          {isLoading && totalDuration === 0 && (
            <div className="absolute inset-0 rounded-full bg-gradient-to-r from-transparent via-gold-main/40 to-transparent animate-pulse" />
          )}

          {/* Buffered progress track */}
          {bufferedPercent > 0 && (
            <div
              className="absolute top-0 left-0 h-full rounded-full bg-white/25 transition-all duration-300 pointer-events-none"
              style={{ width: `${bufferedPercent}%` }}
            />
          )}

          {/* Hover preview highlight */}
          {hoverPercent !== null && !isDragging && totalDuration > 0 && (
            <div
              className="absolute top-0 left-0 h-full rounded-full bg-gold-light/20 pointer-events-none"
              style={{ width: `${hoverPercent}%` }}
            />
          )}

          {/* Active played track */}
          <div
            className="absolute top-0 left-0 h-full rounded-full bg-gradient-to-r from-gold-dark via-gold-main to-gold-light shadow-[0_0_10px_rgba(201,168,76,0.45)] pointer-events-none"
            style={{ width: `${progressPercent}%` }}
          />

          {/* Interactive Scrubber Thumb (visible on touch & hover) */}
          {totalDuration > 0 && (
            <div
              className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 rounded-full bg-white border-2 border-gold-main shadow-[0_0_0_3px_rgba(201,168,76,0.22),0_2px_6px_rgba(0,0,0,0.45)] pointer-events-none transition-transform duration-150 ${
                compact
                  ? 'w-3 h-3 scale-90 group-hover:scale-110'
                  : isDragging
                    ? 'w-4 h-4 scale-115 shadow-[0_0_0_5px_rgba(201,168,76,0.35)]'
                    : isPlaying
                      ? 'w-3.5 h-3.5 scale-100 group-hover:scale-115'
                      : 'w-3.5 h-3.5 scale-90 group-hover:scale-115'
              }`}
              style={{ left: `${progressPercent}%` }}
            />
          )}

          {/* Live Time Preview Tooltip (hover & touch drag) */}
          {previewTime !== null && totalDuration > 0 && (
            <div
              className={`absolute ${
                compact ? 'bottom-5' : 'bottom-6'
              } -translate-x-1/2 bg-[#1A1209] border border-gold-main/50 text-gold-light text-[10px] font-mono font-bold tabular-nums px-2 py-0.5 rounded-md shadow-xl pointer-events-none z-50 whitespace-nowrap`}
              style={{ left: `${clampedTooltipPercent}%` }}
            >
              {formatTime(previewTime)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
