import {AbandonedSteelForge} from './AbandonedSteelForge';
import {AccumulatedKnowledge} from './AccumulatedKnowledge';
import {AerospaceMission} from './AerospaceMission';
import {Aerotech} from './Aerotech';
import {AgricolaInc} from './AgricolaInc';
import {AlliedResearch} from './AlliedResearch';
import {Aristarchus} from './Aristarchus';
import {Athena} from './Athena';
import {BotanicalHarvest} from './BotanicalHarvest';
import {ByElection} from './ByElection';
import {CardName} from '../../../common/cards/CardName';
import {ColonialOne} from './ColonialOne';
import {CommitteeRepresentative} from './CommitteeRepresentative';
import {CorporateAlliance} from './CorporateAlliance';
import {CuriosityII} from './CuriosityII';
import {CyanobacteriaPods} from './CyanobacteriaPods';
import {EcologyLake} from './EcologyLake';
import {EnergyBeam} from './EnergyBeam';
import {Eris} from './Eris';
import {ExecutiveOrder} from './ExecutiveOrder';
import {FortifiedOutpost} from './FortifiedOutpost';
import {GamblingHouse} from './GamblingHouse';
import {GeothermalVent} from './GeothermalVent';
import {GlobalEventName} from '../../../common/turmoil/globalEvents/GlobalEventName';
import {GreenMarsInitiative} from './GreenMarsInitiative';
import {GroundwaterMohole} from './GroundwaterMohole';
import {HeatFirstInitiative} from './HeatFirstInitiative';
import {Hotsprings} from './Hotsprings';
import {Incite} from './Incite';
import {IntellectualistMovement} from './IntellectualistMovement';
import {JunkVentures} from './JunkVentures';
import {LabourUnion} from './LabourUnion';
import {LaserFactory} from './LaserFactory';
import {LeadershipSummit} from './LeadershipSummit';
import {MaraboutShiritori} from './MaraboutShiritori';
import {MarsCoalition} from './MarsCoalition';
import {MartianLumberYard} from './MartianLumberYard';
import {MartianRepublic} from './MartianRepublic';
import {Microalgae} from './Microalgae';
import {Midas} from './Midas';
import {MiningImprovements} from './MiningImprovements';
import {ModuleManifest} from '../ModuleManifest';
import {NewMarsResearchFacility} from './NewMarsResearchFacility';
import {PerseveranceLanding} from './PerseveranceLanding';
import {PerseveranceLandingAres} from '@/server/cards/community/PerseveranceLandingAres';
import {Playwrights} from './Playwrights';
import {PoliticalUprising} from './PoliticalUprising';
import {PreservationistCampaign} from './PreservationistCampaign';
import {ProjectTen} from './ProjectTen';
import {ProjectWorkshop} from './ProjectWorkshop';
import {ResearchGrant} from './ResearchGrant';
import {SecretSantaSociety} from './SecretSantaSociety';
import {SolarBatteries} from './SolarBatteries';
import {Spaceways} from './Spaceways';
import {SpecialDesignProxy} from './SpecialDesignProxy';
import {Stakeholders} from './Stakeholders';
import {TempestInc} from './TempestInc';
import {TerraformingMission} from './TerraformingMission';
import {TerrainAcquisition} from './TerrainAcquisition';
import {TharsisPrototypeCity} from './TharsisPrototypeCity';
import {TradeAdvance} from './TradeAdvance';
import {TradeInfrastructure} from './TradeInfrastructure';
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
    [CardName.ARISTARCHUS]: {Factory: Aristarchus},
    [CardName.SPACEWAYS]: {Factory: Spaceways},
    [CardName.LABOUR_UNION]: {Factory: LabourUnion},
    [CardName.PROJECT_TEN]: {Factory: ProjectTen},
    [CardName.MARABOUT_SHIRITORI]: {Factory: MaraboutShiritori},
    [CardName.SECRET_SANTA_SOCIETY]: {Factory: SecretSantaSociety},
    [CardName.TEMPEST_INC]: {Factory: TempestInc},
    [CardName.COLONIAL_ONE]: {Factory: ColonialOne, compatibility: 'colonies'},
    [CardName.MARS_COALITION]: {Factory: MarsCoalition, compatibility: 'turmoil'},
  },
  preludeCards: {
    [CardName.RESEARCH_GRANT]: {Factory: ResearchGrant},
    [CardName.VALUABLE_GASES]: {Factory: ValuableGases, compatibility: 'venus'},
    [CardName.AEROSPACE_MISSION]: {Factory: AerospaceMission, compatibility: 'colonies'},
    [CardName.TRADE_ADVANCE]: {Factory: TradeAdvance, compatibility: 'colonies'},
    [CardName.POLITICAL_UPRISING]: {Factory: PoliticalUprising, compatibility: 'turmoil'},
    [CardName.BY_ELECTION]: {Factory: ByElection, compatibility: 'turmoil'},
    [CardName.EXECUTIVE_ORDER]: {Factory: ExecutiveOrder, compatibility: 'turmoil'},
    [CardName.GEOTHERMAL_VENT]: {Factory: GeothermalVent},
    [CardName.TRADE_INFRASTRUCTURE]: {Factory: TradeInfrastructure, compatibility: 'colonies'},
    [CardName.BOTANICAL_HARVEST]: {Factory: BotanicalHarvest},
    [CardName.MARTIAN_LUMBER_YARD]: {Factory: MartianLumberYard},
    [CardName.LASER_FACTORY]: {Factory: LaserFactory},
    [CardName.SOLAR_BATTERIES]: {Factory: SolarBatteries},
    [CardName.MINING_IMPROVEMENTS]: {Factory: MiningImprovements},
    [CardName.STAKEHOLDERS]: {Factory: Stakeholders},
    [CardName.ENERGY_BEAM]: {Factory: EnergyBeam},
    [CardName.CYANOBACTERIA_PODS]: {Factory: CyanobacteriaPods},
    [CardName.ACCUMULATED_KNOWLEDGE]: {Factory: AccumulatedKnowledge},
    [CardName.FORTIFIED_OUTPOST]: {Factory: FortifiedOutpost},
    [CardName.GAMBLING_HOUSE]: {Factory: GamblingHouse},
    [CardName.ABANDONED_STEEL_FORGE]: {Factory: AbandonedSteelForge},
    [CardName.MICROALGAE]: {Factory: Microalgae},
    [CardName.TERRAFORMING_MISSION]: {Factory: TerraformingMission},
    [CardName.WILDLIFE_SPONSORS]: {Factory: WildlifeSponsors},
    [CardName.ECOLOGY_LAKE]: {Factory: EcologyLake},
    [CardName.THARSIS_PROTOTYPE_CITY]: {Factory: TharsisPrototypeCity},
    [CardName.GROUNDWATER_MOHOLE]: {Factory: GroundwaterMohole},
    [CardName.NEW_MARS_RESEARCH_FACILITY]: {Factory: NewMarsResearchFacility},
    [CardName.TERRAIN_ACQUISITION]: {Factory: TerrainAcquisition},
    [CardName.HEAT_FIRST_INITIATIVE]: {Factory: HeatFirstInitiative, compatibility: 'turmoil'},
    [CardName.MARTIAN_REPUBLIC]: {Factory: MartianRepublic, compatibility: 'turmoil'},
    [CardName.PRESERVATIONIST_CAMPAIGN]: {Factory: PreservationistCampaign, compatibility: 'turmoil'},
    [CardName.CORPORATE_ALLIANCE]: {Factory: CorporateAlliance, compatibility: 'turmoil'},
    [CardName.GREEN_MARS_INITIATIVE]: {Factory: GreenMarsInitiative, compatibility: 'turmoil'},
    [CardName.INTELLECTUALIST_MOVEMENT]: {Factory: IntellectualistMovement, compatibility: 'turmoil'},
    [CardName.COMMITTEE_REPRESENTATIVE]: {Factory: CommitteeRepresentative, compatibility: 'turmoil'},
    [CardName.ALLIED_RESEARCH]: {Factory: AlliedResearch},
  },
  projectCards: {
    [CardName.SPECIAL_DESIGN_PROXY]: {Factory: SpecialDesignProxy, instantiate: false},
    [CardName.PERSEVERANCE_LANDING]: {Factory: PerseveranceLanding},
    [CardName.PERSEVERANCE_LANDING_ARES]: {Factory: PerseveranceLandingAres, compatibility: 'ares'},
  },
  globalEvents: {
    [GlobalEventName.LEADERSHIP_SUMMIT]: {Factory: LeadershipSummit},
  },
});
