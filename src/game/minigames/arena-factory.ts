import { ArenaPrototypeId } from '../../app/domain/entities/arena-debrief';
import { ArenaMode } from './arena-mode.interface';
import {
  CertBrBankerShieldMode,
  ItamaratyTelegraphMode,
  PixLgpdBulletTimeMode,
  RnpBackboneChainMode,
  SerproBatchAuditMode,
} from './modes/brazil-eras.modes';
import { MemoryIoMode } from './modes/memory-io.mode';
import {
  EnigmaRotorRunMode,
  PacketDefenderMode,
  RansomwareSurvivalMode,
  ReaperMazeMode,
} from './modes/world-eras.modes';

export function createArenaModeByPrototype(prototypeId: ArenaPrototypeId): ArenaMode {
  switch (prototypeId) {
    case 'm1-rotors':
      return new EnigmaRotorRunMode();
    case 'br1-itamaraty-morse':
      return new ItamaratyTelegraphMode();
    case 'm2-memory-io':
      return new MemoryIoMode();
    case 'br2-serpro-conveyor':
      return new SerproBatchAuditMode();
    case 'm3-reaper-maze':
      return new ReaperMazeMode();
    case 'br3-rnp-backbone':
      return new RnpBackboneChainMode();
    case 'm4-packet-defender':
      return new PacketDefenderMode();
    case 'br4-certbr-banker':
      return new CertBrBankerShieldMode();
    case 'm5-ransomware-io':
      return new RansomwareSurvivalMode();
    case 'br5-pix-lgpd-med':
      return new PixLgpdBulletTimeMode();
  }
}
