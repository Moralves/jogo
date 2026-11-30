import { ArenaPrototypeId } from '../../app/domain/entities/arena-debrief';
import { ArenaMode } from './arena-mode.interface';
import {
  CyberTraceSnakeMode,
  PortInvadersMode,
  PunchcardBreakoutMode,
  ReaperMazeMode,
  TelegraphFroggerMode,
} from './modes/classic-arcade.modes';
import {
  ArpanetWormMode,
  BrainHexHuntMode,
  EnigmaRotorRunMode,
  MulticsRingsMode,
  OtpBitStreamMode,
} from './modes/early-eras.modes';
import { MemoryIoMode } from './modes/memory-io.mode';
import {
  FirewallPortalsMode,
  PacketDefenderMode,
  RansomwareSurvivalMode,
  ZeroTrustPulseMode,
} from './modes/modern-eras.modes';

export function createArenaModeByPrototype(prototypeId: ArenaPrototypeId): ArenaMode {
  switch (prototypeId) {
    case 'm1-rotors':
      return new EnigmaRotorRunMode();
    case 'm1-otp':
      return new OtpBitStreamMode();
    case 'm1-telegraph':
      return new TelegraphFroggerMode();
    case 'm2-memory-io':
      return new MemoryIoMode();
    case 'm2-multics-rings':
      return new MulticsRingsMode();
    case 'm2-punchcard':
      return new PunchcardBreakoutMode();
    case 'm3-worm-io':
      return new ArpanetWormMode();
    case 'm3-reaper-maze':
      return new ReaperMazeMode();
    case 'm3-brain-hunt':
      return new BrainHexHuntMode();
    case 'm4-packet-defender':
      return new PacketDefenderMode();
    case 'm4-port-invaders':
      return new PortInvadersMode();
    case 'm4-firewall-portals':
      return new FirewallPortalsMode();
    case 'm5-ransomware-io':
      return new RansomwareSurvivalMode();
    case 'm5-snake-trace':
      return new CyberTraceSnakeMode();
    case 'm5-zerotrust-pulse':
      return new ZeroTrustPulseMode();
  }
}
