import { Component, inject, Input } from '@angular/core';
import { MusicAudioService } from '../../../../core/services/music-audio.service';

@Component({
  selector: 'app-audio-control',
  standalone: true,
  template: `
    <div class="audio-control" [class.compact]="compact" data-testid="audio-control">
      <button
        type="button"
        class="mute-btn"
        [class.muted]="audio.muted()"
        (click)="audio.toggleMuted()"
        [attr.aria-label]="audio.muted() ? 'Ativar áudio' : 'Silenciar áudio'"
        data-testid="audio-mute-btn"
      >
        {{ audio.muted() ? 'Mudo' : 'Som' }}
      </button>
      <input
        type="range"
        class="volume-slider"
        min="0"
        max="100"
        step="5"
        [value]="audio.muted() ? 0 : audio.volume()"
        (input)="onVolumeInput($event)"
        aria-label="Volume da música"
        data-testid="audio-volume-slider"
      />
      <span class="volume-pct" data-testid="audio-volume-value">
        {{ audio.muted() ? 0 : audio.volume() }}%
      </span>
    </div>
  `,
  styles: [
    `
      .audio-control {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
        background: rgba(10, 16, 23, 0.9);
        border: 1px solid var(--ce-border);
      }

      .audio-control.compact {
        padding: 4px 8px;
        gap: 6px;
      }

      .mute-btn {
        min-height: 28px;
        padding: 3px 8px;
        background: rgba(56, 229, 140, 0.12);
        border: 1px solid rgba(56, 229, 140, 0.45);
        color: var(--ce-phosphor);
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 700;
        white-space: nowrap;
      }

      .mute-btn.muted {
        background: rgba(232, 168, 73, 0.12);
        border-color: rgba(232, 168, 73, 0.55);
        color: var(--ce-amber);
      }

      .volume-slider {
        width: 82px;
        accent-color: var(--ce-phosphor);
        cursor: pointer;
        margin: 0;
      }

      .audio-control.compact .volume-slider {
        width: 64px;
      }

      .volume-pct {
        min-width: 32px;
        text-align: right;
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 700;
        color: var(--ce-text-secondary);
      }
    `,
  ],
})
export class AudioControlComponent {
  readonly audio = inject(MusicAudioService);
  @Input() compact = false;

  onVolumeInput(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    if (!target) {
      return;
    }
    this.audio.setVolume(Number(target.value));
  }
}
