import {AbandonedSteelForge} from './AbandonedSteelForge';
import {AccumulatedKnowledge} from './AccumulatedKnowledge';
import {AerospaceMission} from './AerospaceMission';
import {Aerotech} from './Aerotech';
import {AgricolaInc} from './AgricolaInc';
import {Athena} from './Athena';
import {ByElection} from './ByElection';
import {CardName} from '../../../common/cards/CardName';
import {CuriosityII} from './CuriosityII';
import {CyanobacteriaPods} from './CyanobacteriaPods';
import {Eris} from './Eris';
import {ExecutiveOrder} from './ExecutiveOrder';
import {GlobalEventName} from '../../../common/turmoil/globalEvents/GlobalEventName';
import {Hotsprings} from './Hotsprings';
import {Incite} from './Incite';
import {JunkVentures} from './JunkVentures';
import {LaserFactory} from './LaserFactory';
import {LeadershipSummit} from './LeadershipSummit';
import {MartianLumberYard} from './MartianLumberYard';
import {Midas} from './Midas';
import {MiningImprovements} from './MiningImprovements';
import {ModuleManifest} from '../ModuleManifest';
import {NewMarsResearchFacility} from './NewMarsResearchFacility';
import {Playwrights} from './Playwrights';
import {PoliticalUprising} from './PoliticalUprising';
import {ProjectWorkshop} from './ProjectWorkshop';
import {ResearchGrant} from './ResearchGrant';
import {SecretSantaSociety} from './SecretSantaSociety';
import {Spaceways} from './Spaceways';
import {SpecialDesignProxy} from './SpecialDesignProxy';
import {Stakeholders} from './Stakeholders';
import {TradeAdvance} from './TradeAdvance';
import {UnitedNationsMissionOne} from './UnitedNationsMissionOne';
import {ValuableGases} from './ValuableGases';
import {WildlifeSponsors} from './WildlifeSponsors';

export const COMMUNITY_CARD_MANIFEST = new ModuleManifest({
  module: 'community',
  corporationCards: {
    [CardName.AEROTECH]: {Factory: Aerotech},
    [CardName.AGRICOLA_INC]: {Factory: AgricolaInc},
    [CardName.HOTSPRINGS]: {Factory: Hotsprings},
    [CardName.INCITE]: {Factory: Incite, compatibility: 'turmoil'},
    [CardName.PLAYWRIGHTS]: {Factory: Playwrights},
    [CardName.PROJECT_WORKSHOP]: {Factory: ProjectWorkshop},
    [CardName.CURIOSITY_II]: {Factory: CuriosityII},
    [CardName.MIDAS]: {Factory: Midas},
    [CardName.UNITED_NATIONS_MISSION_ONE]: {Factory: UnitedNationsMissionOne},
    [CardName.JUNK_VENTURES]: {Factory: JunkVentures},
    [CardName.ERIS]: {Factory: Eris, compatibility: 'ares'},
    [CardName.ATHENA]: {Factory: Athena, compatibility: 'ares'},
    [CardName.SPACEWAYS]: {Factory: Spaceways},
    [CardName.SECRET_SANTA_SOCIETY]: {Factory: SecretSantaSociety},
  },
  preludeCards: {
    [CardName.RESEARCH_GRANT]: {Factory: ResearchGrant},
    [CardName.VALUABLE_GASES]: {Factory: ValuableGases, compatibility: 'venus'},
    [CardName.AEROSPACE_MISSION]: {Factory: AerospaceMission, compatibility: 'colonies'},
    [CardName.TRADE_ADVANCE]: {Factory: TradeAdvance, compatibility: 'colonies'},
    [CardName.POLITICAL_UPRISING]: {Factory: PoliticalUprising, compatibility: 'turmoil'},
    [CardName.BY_ELECTION]: {Factory: ByElection, compatibility: 'turmoil'},
    [CardName.EXECUTIVE_ORDER]: {Factory: ExecutiveOrder, compatibility: 'turmoil'},
    [CardName.MARTIAN_LUMBER_YARD]: {Factory: MartianLumberYard},
    [CardName.LASER_FACTORY]: {Factory: LaserFactory},
    [CardName.MINING_IMPROVEMENTS]: {Factory: MiningImprovements},
    [CardName.STAKEHOLDERS]: {Factory: Stakeholders},
    [CardName.CYANOBACTERIA_PODS]: {Factory: CyanobacteriaPods},
    [CardName.ACCUMULATED_KNOWLEDGE]: {Factory: AccumulatedKnowledge},
    [CardName.ABANDONED_STEEL_FORGE]: {Factory: AbandonedSteelForge},
    [CardName.WILDLIFE_SPONSORS]: {Factory: WildlifeSponsors},
    [CardName.NEW_MARS_RESEARCH_FACILITY]: {Factory: NewMarsResearchFacility},
  },
  projectCards: {
    [CardName.SPECIAL_DESIGN_PROXY]: {Factory: SpecialDesignProxy, instantiate: false},
  },
  globalEvents: {
    [GlobalEventName.LEADERSHIP_SUMMIT]: {Factory: LeadershipSummit},
  },
});
