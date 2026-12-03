import { Component, Input } from '@angular/core';

export type SentinelLogoVariant = 'hero' | 'hud' | 'badge';

@Component({
  selector: 'app-sentinel-logo',
  standalone: true,
  template: `
    <span
      class="sentinel-logo"
      [class.variant-hero]="variant === 'hero'"
      [class.variant-hud]="variant === 'hud'"
      [class.variant-badge]="variant === 'badge'"
      [style.width.px]="size"
      [style.height.px]="size"
      [attr.aria-hidden]="decorative ? 'true' : null"
      data-testid="sentinel-logo"
    >
      @if (variant === 'hero') {
        <span class="ambient-halo" aria-hidden="true"></span>
      }
      <img
        class="logo-layer logo-open"
        src="assets/logo/sentinel-logo-open.png"
        [alt]="decorative ? '' : 'Olho Vigia — Operação Sentinela'"
        [attr.width]="size"
        [attr.height]="size"
        draggable="false"
        decoding="async"
      />
      <img
        class="logo-layer logo-half"
        src="assets/logo/sentinel-logo-half.png"
        alt=""
        aria-hidden="true"
        [attr.width]="size"
        [attr.height]="size"
        draggable="false"
        decoding="async"
      />
      <img
        class="logo-layer logo-closed"
        src="assets/logo/sentinel-logo-closed.png"
        alt=""
        aria-hidden="true"
        [attr.width]="size"
        [attr.height]="size"
        draggable="false"
        decoding="async"
      />
      <img
        class="logo-layer logo-glow"
        src="assets/logo/sentinel-logo-glow.png"
        alt=""
        aria-hidden="true"
        [attr.width]="size"
        [attr.height]="size"
        draggable="false"
        decoding="async"
      />
    </span>
  `,
  styles: [
    `
      :host {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        line-height: 0;
      }

      .sentinel-logo {
        --blink-duration: 4.4s;
        position: relative;
        display: inline-block;
        flex-shrink: 0;
        user-select: none;
      }

      .variant-hero {
        --blink-duration: 4.2s;
      }

      .variant-hud {
        --blink-duration: 5.4s;
      }

      .variant-badge {
        --blink-duration: 4.8s;
      }

      .ambient-halo {
        position: absolute;
        inset: -14%;
        border-radius: 50%;
        background: radial-gradient(
          circle,
          rgba(56, 229, 140, 0.3) 0%,
          rgba(232, 168, 73, 0.1) 46%,
          rgba(10, 14, 18, 0) 72%
        );
        pointer-events: none;
        animation: eyeHaloCycle var(--blink-duration) linear infinite;
      }

      .logo-layer {
        position: absolute;
        inset: 0;
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        image-rendering: pixelated;
        image-rendering: crisp-edges;
        pointer-events: none;
        will-change: opacity;
      }

      .logo-open {
        opacity: 1;
        filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.58));
      }

      .logo-half {
        opacity: 0;
        animation: eyeHalfBlink var(--blink-duration) linear infinite;
      }

      .logo-closed {
        opacity: 0;
        animation: eyeClosedBlink var(--blink-duration) linear infinite;
      }

      .logo-glow {
        opacity: 0;
        filter: drop-shadow(0 0 10px rgba(56, 229, 140, 0.52));
        animation: eyeGlowFlare var(--blink-duration) linear infinite;
      }

      .variant-hud .logo-glow {
        filter: drop-shadow(0 0 5px rgba(56, 229, 140, 0.4));
      }

      .variant-hero:hover .logo-glow {
        opacity: 1;
        filter: drop-shadow(0 0 14px rgba(56, 229, 140, 0.68));
      }

      /* Snappy pixel-art eyelid transition: open -> half -> closed -> half -> bright vigilant flare */
      @keyframes eyeHalfBlink {
        0%,
        65.9% {
          opacity: 0;
        }
        66%,
        68.4% {
          opacity: 1;
        }
        68.5%,
        72.4% {
          opacity: 0;
        }
        72.5%,
        74.9% {
          opacity: 1;
        }
        75%,
        100% {
          opacity: 0;
        }
      }

      @keyframes eyeClosedBlink {
        0%,
        68.4% {
          opacity: 0;
        }
        68.5%,
        72.4% {
          opacity: 1;
        }
        72.5%,
        100% {
          opacity: 0;
        }
      }

      @keyframes eyeGlowFlare {
        0%,
        74.9% {
          opacity: 0;
        }
        76% {
          opacity: 1;
        }
        83% {
          opacity: 0.92;
        }
        92%,
        100% {
          opacity: 0;
        }
      }

      @keyframes eyeHaloCycle {
        0%,
        65% {
          opacity: 0.48;
          transform: scale(0.96);
        }
        69%,
        72% {
          opacity: 0.18;
          transform: scale(0.9);
        }
        76%,
        83% {
          opacity: 1;
          transform: scale(1.08);
        }
        93%,
        100% {
          opacity: 0.48;
          transform: scale(0.96);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .ambient-halo,
        .logo-half,
        .logo-closed,
        .logo-glow {
          animation: none !important;
        }

        .logo-half,
        .logo-closed {
          opacity: 0 !important;
        }

        .variant-hero .logo-glow {
          opacity: 0.45;
        }
      }
    `,
  ],
})
export class SentinelLogoComponent {
  @Input() size = 64;
  @Input() variant: SentinelLogoVariant = 'badge';
  @Input() decorative = true;
}
