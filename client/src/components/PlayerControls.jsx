import { useRef } from 'react'
import {
  PlaySolidIcon,
  PauseIcon,
  SkipBackIcon,
  SkipForwardIcon,
  VolumeIcon,
  VolumeOffIcon,
  MaximizeIcon,
  MinimizeIcon,
  RotateIcon,
} from './Icons.jsx'
import { formatTime } from '../lib/formatTime.js'

/**
 * @file Transport controls under the video: seek bar, play/pause, ±10s skips,
 * volume group and the time readout. Presentational — playback state and the
 * <video> ref are owned by pages/Room.jsx.
 */

/**
 * @param {object} props
 * @param {React.RefObject} props.progressRef   container used for click-to-seek math
 * @param {number} props.pct                    played percentage (0–100)
 * @param {(clientX: number) => void} props.onSeek   viewport x of the seek point;
 *        pointer-based so mouse, touch and pen all scrub the same way
 * @param {boolean} props.isPlaying
 * @param {() => void} props.onTogglePlay
 * @param {(seconds: number) => void} props.onSkip
 * @param {number} props.volume                 0–1
 * @param {boolean} props.isMuted
 * @param {(e: ChangeEvent) => void} props.onVolumeChange
 * @param {() => void} props.onToggleMute
 * @param {number} props.currentTime            seconds
 * @param {number} props.duration               seconds; 0 until metadata loads
 * @param {string} props.videoName              shown as "now playing", if any
 * @param {boolean} [props.isFullscreen]        toggles the fullscreen icon
 * @param {() => void} [props.onToggleFullscreen]
 * @param {boolean} [props.isOrientationLocked] true while landscape orientation
 *                                              is locked (lights the button)
 * @param {() => void} [props.onToggleOrientation]
 *                                              fullscreen + landscape lock toggle
 *                                              (touch devices only; omit to hide)
 * @param {boolean} [props.disabled]            gray out transport + seek when the
 *                                              active source can't be synced
 */
export default function PlayerControls({
  progressRef,
  pct,
  onSeek,
  isPlaying,
  onTogglePlay,
  onSkip,
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  currentTime,
  duration,
  videoName,
  isFullscreen = false,
  onToggleFullscreen,
  isOrientationLocked = false,
  onToggleOrientation,
  disabled = false,
}) {
  const draggingRef = useRef(null)

  const handlePointerDown = (e) => {
    if (disabled) return
    // Capture keeps the scrub alive when a finger slides off the thin bar.
    e.currentTarget.setPointerCapture?.(e.pointerId)
    draggingRef.current = e.pointerId
    onSeek?.(e.clientX)
  }

  const handlePointerMove = (e) => {
    if (draggingRef.current !== e.pointerId) return
    onSeek?.(e.clientX)
  }

  const handlePointerEnd = (e) => {
    if (draggingRef.current !== e.pointerId) return
    draggingRef.current = null
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  // Keyboard equivalent: translate ±5s into the same clientX-based callback.
  const handleSeekKey = (e) => {
    if (disabled || !duration) return
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
    e.preventDefault()
    const delta = e.key === 'ArrowLeft' ? -5 : 5
    const target = Math.min(Math.max(currentTime + delta, 0), duration)
    const rect = e.currentTarget.getBoundingClientRect()
    onSeek?.(rect.left + (target / duration) * rect.width)
  }

  return (
    <div className={`room__controls ${disabled ? 'room__controls--disabled' : ''}`}>
      {/* Progress Bar */}
      <div
        className="room__progress"
        ref={progressRef}
        id="progress-bar"
        role="slider"
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        tabIndex={disabled ? -1 : 0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onKeyDown={handleSeekKey}
      >
        <div className="room__progress-fill" style={{ width: `${pct}%` }} />
        <div className="room__progress-thumb" style={{ left: `${pct}%` }} />
      </div>

      <div className="room__controls-row">
        <div className="room__controls-left">
          <button
            className="room__ctrl-btn"
            id="btn-play-pause"
            onClick={disabled ? undefined : onTogglePlay}
            disabled={disabled}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <PauseIcon size={20} />
            ) : (
              <PlaySolidIcon size={20} />
            )}
          </button>

          <button
            className="room__ctrl-btn"
            id="btn-skip-back"
            onClick={() => onSkip(-10)}
            disabled={disabled}
            title="Back 10s"
          >
            <SkipBackIcon size={18} />
          </button>

          <button
            className="room__ctrl-btn"
            id="btn-skip-fwd"
            onClick={() => onSkip(10)}
            disabled={disabled}
            title="Forward 10s"
          >
            <SkipForwardIcon size={18} />
          </button>

          <div className="room__volume-group">
            <button
              className="room__ctrl-btn"
              id="btn-mute"
              onClick={onToggleMute}
              title={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted || volume === 0 ? <VolumeOffIcon size={18} /> : <VolumeIcon size={18} />}
            </button>
            <input
              className="room__volume-slider"
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={onVolumeChange}
              id="volume-slider"
            />
          </div>

          <span className="room__time" id="video-time">
            {formatTime(currentTime)} / {formatTime(duration)}
          </span>
        </div>

        <div className="room__controls-right">
          {videoName && (
            <span className="room__now-playing-label" title={videoName}>
              {videoName.length > 30 ? videoName.slice(0, 30) + '…' : videoName}
            </span>
          )}
          {onToggleOrientation && (
            <button
              className={`room__ctrl-btn room__orientation-btn ${isOrientationLocked ? 'room__ctrl-btn--active' : ''}`}
              id="btn-toggle-orientation"
              onClick={onToggleOrientation}
              title={isOrientationLocked ? 'Back to portrait' : 'Rotate to landscape'}
            >
              <RotateIcon size={18} />
            </button>
          )}
          <button
            className="room__ctrl-btn"
            id="btn-toggle-fullscreen"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? <MinimizeIcon size={18} /> : <MaximizeIcon size={18} />}
          </button>
        </div>
      </div>
    </div>
  )
}
