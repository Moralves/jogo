import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CharacterDefinition } from '../../../../domain/models/character.models';
import { AnalystProfile } from '../../../../domain/models/machine.models';
import {
  ArenaSkillModifiers,
  ChronoSkillDefinition,
  SkillId,
  TravelerRankInfo,
} from '../../../../domain/models/skill.models';
import { SentinelLogoComponent } from '../sentinel-logo/sentinel-logo.component';

@Component({
  selector: 'app-skill-lab-modal',
  standalone: true,
  imports: [SentinelLogoComponent],
  template: `
    <div
      class="lab-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Laboratório do Viajante Temporal"
      data-testid="skill-lab-modal"
    >
      <section class="lab-shell">
        <header class="lab-header">
          <div class="traveler-profile">
            <app-sentinel-logo [size]="38" variant="badge" />
            <div class="avatar-frame">
              <img
                [src]="character.portraitPath"
                [alt]="character.portraitAlt"
                width="48"
                height="48"
              />
            </div>
            <div class="traveler-meta">
              <span class="lab-kicker">LOJA DE HABILIDADES · SOC</span>
              <h2>{{ analyst.nickname || 'Analista SOC' }}</h2>
              <div class="rank-row">
                <span class="rank-pill" data-testid="skill-traveler-rank">
                  NV {{ rank.tier }} · {{ rank.title }}
                </span>
                <span class="rank-hint">{{ rank.nextGoalHint }}</span>
              </div>
            </div>
          </div>

          <div class="header-right">
            <div class="points-wallet">
              <span class="wallet-label">SALDO</span>
              <strong class="wallet-value" data-testid="skill-available-points">
                {{ availablePoints }} PTS
              </strong>
              @if (freeMode) {
                <span class="wallet-sub">Modo Livre (+300 PTS)</span>
              } @else {
                <span class="wallet-sub">Ganhos: {{ earnedScore }} · Gastos: {{ spentPoints }}</span>
              }
            </div>
            <button
              type="button"
              class="close-btn"
              (click)="close.emit()"
              data-testid="skill-lab-close-btn"
            >
              ESC · Fechar
            </button>
          </div>
        </header>

        <div class="modifiers-strip" aria-label="Bônus Ativos">
          <div class="mod-chip" [class.boosted]="modifiers.speedMultiplier > 1">
            <span>VEL</span>
            <strong>{{ modifiers.speedMultiplier }}x</strong>
          </div>
          <div class="mod-chip" [class.boosted]="modifiers.extraTimeSec > 0">
            <span>TEMPO</span>
            <strong>+{{ modifiers.extraTimeSec }}s</strong>
          </div>
          <div class="mod-chip" [class.boosted]="modifiers.pulseRadiusMultiplier > 1">
            <span>ALCANCE</span>
            <strong>{{ modifiers.pulseRadiusMultiplier }}x</strong>
          </div>
          <div class="mod-chip" [class.boosted]="modifiers.extraShieldCharges > 0">
            <span>ESCUDO</span>
            <strong>+{{ modifiers.extraShieldCharges }}</strong>
          </div>
          <div class="mod-chip" [class.boosted]="modifiers.scoreMultiplier > 1">
            <span>PONTOS</span>
            <strong>{{ modifiers.scoreMultiplier }}x</strong>
          </div>
        </div>

        <div class="skills-grid">
          @for (skill of skills; track skill.id) {
            <article
              class="skill-card"
              [class.unlocked]="isUnlocked(skill.id)"
              [class.affordable]="!isUnlocked(skill.id) && availablePoints >= skill.costPoints"
              [style.--skill-accent]="skill.accentHex"
              [attr.data-testid]="'skill-card-' + skill.id"
            >
              <div class="card-top">
                <span class="skill-code">{{ skill.code }}</span>
                <span class="skill-era">{{ skill.eraOrigin }}</span>
              </div>

              <div class="card-title-row">
                <h3>{{ skill.title }}</h3>
                <span class="effect-badge">{{ skill.effectBadge }}</span>
              </div>

              <p class="skill-desc">{{ skill.shortEffect }}</p>
              <span class="skill-history">{{ skill.historicalInspiration }}</span>

              <div class="card-footer">
                <span class="skill-cost">
                  @if (isUnlocked(skill.id)) {
                    EQUIPADA
                  } @else {
                    {{ skill.costPoints }} PTS
                  }
                </span>

                @if (isUnlocked(skill.id)) {
                  <span
                    class="status-active-pill"
                    [attr.data-testid]="'skill-active-' + skill.id"
                  >
                    ATIVA
                  </span>
                } @else {
                  <button
                    type="button"
                    class="unlock-btn"
                    [disabled]="availablePoints < skill.costPoints"
                    (click)="purchase.emit(skill.id)"
                    [attr.data-testid]="'skill-buy-' + skill.id"
                  >
                    @if (availablePoints >= skill.costPoints) {
                      Desbloquear
                    } @else {
                      Faltam {{ skill.costPoints - availablePoints }} PTS
                    }
                  </button>
                }
              </div>
            </article>
          }
        </div>
      </section>
    </div>
  `,
  styles: [
    `
      .lab-backdrop {
        position: absolute;
        inset: 0;
        z-index: 42;
        display: flex;
        align-items: center;
        justify-content: center;
        padding:
          max(14px, var(--ce-safe-top))
          max(16px, var(--ce-safe-right))
          max(14px, var(--ce-safe-bottom))
          max(16px, var(--ce-safe-left));
        background: rgba(6, 10, 15, 0.84);
        backdrop-filter: blur(8px);
      }

      .lab-shell {
        width: min(1140px, 100%);
        max-height: calc(100vh - 28px);
        max-height: calc(100dvh - 24px - var(--ce-safe-top) - var(--ce-safe-bottom));
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        background: linear-gradient(160deg, rgba(12, 20, 29, 0.98), rgba(8, 13, 19, 0.99));
        border: 1px solid rgba(56, 229, 140, 0.48);
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.72);
        padding: 18px 22px 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }

      .lab-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.1);
      }

      .traveler-profile {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .avatar-frame {
        width: 56px;
        height: 56px;
        flex-shrink: 0;
        border: 1.5px solid var(--ce-phosphor);
        background: #080d13;
        overflow: hidden;
      }

      .avatar-frame img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: cover;
        image-rendering: pixelated;
      }

      .traveler-meta {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .lab-kicker {
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.11em;
        color: var(--ce-amber);
      }

      .traveler-meta h2 {
        margin: 0;
        font-size: 20px;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .rank-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
      }

      .rank-pill {
        padding: 2px 8px;
        background: rgba(56, 229, 140, 0.14);
        border: 1px solid rgba(56, 229, 140, 0.55);
        color: var(--ce-phosphor);
        font-family: var(--ce-font-mono);
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
      }

      .rank-hint {
        font-size: 11.5px;
        color: var(--ce-text-secondary);
      }

      .header-right {
        display: flex;
        align-items: center;
        gap: 14px;
      }

      .points-wallet {
        padding: 8px 14px;
        background: rgba(15, 25, 34, 0.94);
        border: 1px solid rgba(232, 168, 73, 0.55);
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 2px;
      }

      .wallet-label {
        font-family: var(--ce-font-mono);
        font-size: 9.5px;
        letter-spacing: 0.1em;
        color: var(--ce-text-secondary);
      }

      .wallet-value {
        font-family: var(--ce-font-mono);
        font-size: 20px;
        font-weight: 800;
        color: var(--ce-amber);
      }

      .wallet-sub {
        font-size: 10.5px;
        color: #9bb1c0;
      }

      .close-btn {
        padding: 9px 14px;
        background: rgba(16, 24, 33, 0.92);
        border: 1px solid var(--ce-border);
        color: var(--ce-text-primary);
        font-family: var(--ce-font-mono);
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }

      .close-btn:hover {
        border-color: var(--ce-phosphor);
        color: var(--ce-phosphor);
      }

      .modifiers-strip {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 10px;
      }

      .mod-chip {
        padding: 7px 10px;
        background: rgba(13, 21, 30, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        color: var(--ce-text-secondary);
      }

      .mod-chip strong {
        color: var(--ce-text-primary);
        font-size: 12.5px;
      }

      .mod-chip.boosted {
        border-color: rgba(56, 229, 140, 0.52);
        background: rgba(20, 48, 36, 0.45);
      }

      .mod-chip.boosted strong {
        color: var(--ce-phosphor);
      }

      .skills-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
      }

      .skill-card {
        padding: 13px 14px;
        background: rgba(11, 18, 26, 0.92);
        border: 1px solid rgba(255, 255, 255, 0.11);
        border-left: 3px solid var(--skill-accent, #38e58c);
        display: flex;
        flex-direction: column;
        gap: 7px;
        transition: border-color 140ms ease, transform 140ms ease;
      }

      .skill-card.affordable:hover {
        border-color: var(--skill-accent, #38e58c);
        transform: translateY(-2px);
      }

      .skill-card.unlocked {
        background: linear-gradient(160deg, rgba(14, 36, 28, 0.9), rgba(10, 20, 26, 0.96));
        border-color: rgba(56, 229, 140, 0.65);
      }

      .card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-family: var(--ce-font-mono);
        font-size: 10px;
      }

      .skill-code {
        color: var(--skill-accent, #38e58c);
        font-weight: 800;
        letter-spacing: 0.08em;
      }

      .skill-era {
        color: var(--ce-text-secondary);
      }

      .card-title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .card-title-row h3 {
        margin: 0;
        font-size: 15px;
        font-weight: 800;
        color: var(--ce-text-primary);
      }

      .effect-badge {
        padding: 2px 7px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid var(--skill-accent, #38e58c);
        color: var(--skill-accent, #38e58c);
        font-family: var(--ce-font-mono);
        font-size: 10px;
        font-weight: 800;
        white-space: nowrap;
      }

      .skill-desc {
        margin: 0;
        font-size: 12.5px;
        line-height: 1.42;
        color: #d7e4ed;
      }

      .skill-history {
        margin: 0;
        font-size: 11px;
        line-height: 1.38;
        color: #8ea4b5;
      }

      .card-footer {
        margin-top: auto;
        padding-top: 8px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .skill-cost {
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 700;
        color: var(--ce-amber);
      }

      .skill-card.unlocked .skill-cost {
        color: var(--ce-phosphor);
      }

      .unlock-btn {
        padding: 7px 12px;
        background: var(--ce-phosphor);
        border: 1px solid var(--ce-phosphor);
        color: #071115;
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
      }

      .unlock-btn:disabled {
        background: rgba(30, 42, 54, 0.9);
        border-color: rgba(255, 255, 255, 0.14);
        color: #7b90a1;
        cursor: not-allowed;
      }

      .status-active-pill {
        padding: 5px 11px;
        background: rgba(56, 229, 140, 0.18);
        border: 1px solid var(--ce-phosphor);
        color: var(--ce-phosphor);
        font-family: var(--ce-font-mono);
        font-size: 11px;
        font-weight: 800;
        letter-spacing: 0.08em;
      }

      @media (max-width: 900px) {
        .lab-header { flex-wrap: wrap; gap: 12px; }
        .modifiers-strip { grid-template-columns: repeat(auto-fit, minmax(96px, 1fr)); }
        .skills-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }

      @media (max-width: 600px) {
        .lab-shell { padding: 14px; gap: 12px; }
        .traveler-meta h2 { font-size: 17px; }
        .header-right { width: 100%; justify-content: space-between; }
        .points-wallet { align-items: flex-start; }
        .skills-grid { grid-template-columns: 1fr; }
        .close-btn, .unlock-btn { min-height: 44px; }
      }
    `,
  ],
})
export class SkillLabModalComponent {
  @Input({ required: true }) analyst!: AnalystProfile;
  @Input({ required: true }) character!: CharacterDefinition;
  @Input({ required: true }) skills: readonly ChronoSkillDefinition[] = [];
  @Input({ required: true }) unlockedSkillIds: readonly SkillId[] = [];
  @Input({ required: true }) modifiers!: ArenaSkillModifiers;
  @Input({ required: true }) rank!: TravelerRankInfo;
  @Input() availablePoints = 0;
  @Input() earnedScore = 0;
  @Input() spentPoints = 0;
  @Input() freeMode = false;

  @Output() readonly purchase = new EventEmitter<SkillId>();
  @Output() readonly close = new EventEmitter<void>();

  isUnlocked(skillId: SkillId): boolean {
    return this.unlockedSkillIds.includes(skillId);
  }
}
