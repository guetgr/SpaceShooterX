"use strict";
// Bestiaire : liste des ennemis et sauvegarde.

const BESTIARY_KEY = 'ssx_bestiary_v1';

function getBestiary(){
  try {
    const raw = JSON.parse(localStorage.getItem(BESTIARY_KEY) || 'null');
    if (raw && typeof raw === 'object') return { kills: raw.kills || {} };
  } catch(e){ /* ignore */ }
  return { kills:{} };
}

function setBestiary(b){
  try { localStorage.setItem(BESTIARY_KEY, JSON.stringify(b)); } catch(e){ /* ignore */ }
}

const BESTIARY_LIST = [
  { type:'grunt',         label:'GRUNT',          tex:'gruntSheet',   frame:0 },
  { type:'diver',         label:'DIVER',          tex:'diverSheet',   frame:0 },
  { type:'shooter',       label:'SHOOTER',        tex:'shooterSheet', frame:0 },
  { type:'charo',         label:'CHARO',          tex:'charoSheet',   frame:0 },
  { type:'turret',        label:'TURRET',         tex:'turretSheet',  frame:0 },
  { type:'drone',         label:'DRONE',          tex:'droneSheet', frame:0 },
  { type:'splitter',      label:'SPLITTER',       tex:'splitterIdle', frame:0 },
  { type:'splitterMini',  label:'SPLITTER MINI',  tex:'splitterMiniIdle', frame:0 },
  { type:'shieldedGrunt', label:'GRUNT BLINDE',   tex:'shieldedGrunt2' },
  { type:'mine',          label:'MINE',           tex:'mine2' },
  { type:'tank',          label:'TANK',           tex:'tankSheet', frame:0 },
  { type:'bomber',        label:'BOMBER',         tex:'bomberSheet', frame:0 },
  { type:'sat',           label:'SATELLITE',      tex:'tutoSat', frame:0 },
  { type:'satgun',        label:'SATELLITE ARME', tex:'satgunSheet', frame:0 },
  { type:'bras',          label:'BRAS ECARTES',   tex:'brasSheet', frame:0 },
  { type:'pilleur',       label:'PILLEUR',        tex:'plSheet', frame:0 },
  { type:'eclaireur',     label:'ECLAIREUR',      tex:'ecSheet', frame:0 },
  { type:'sniper',        label:'SNIPER',         tex:'sniperIdle', frame:0 },
  { type:'swarmer',       label:'SWARMER',        tex:'swarmerSheet', frame:0 },
  { type:'healer',        label:'HEALER',         tex:'healerIdle', frame:0 },
  { type:'ghost',         label:'FANTOME',        tex:'ghostIdle', frame:0 },
  { type:'elite',         label:'ELITE',          tex:'eliteSheet', frame:0 },
  { type:'mothership',    label:'MOTHERSHIP',     tex:'motherIdle', frame:0 },
  { type:'vortex',        label:'VORTEX',         tex:'vortexIdle', frame:0 },
  { type:'kamikaze',      label:'KAMIKAZE',        tex:'kamiIdle', frame:0 },
  { type:'golden',        label:'TRESORIN',        tex:'goIdle',      frame:0 },
  { type:'spider',        label:'ARAIGNEE',        tex:'spIdle',      frame:0 },
  { type:'meteor',        label:'METEORITE',       tex:'mtRed',       frame:0 },
  { type:'boss',          label:'BOSS DREADNOUGHT', tex:'bossSheet', frame:0, bossId:'dread' }, // ancienne clé 'boss' = Dreadnought: les anciens compteurs sont conservés
  { type:'boss_faucheuse', label:'BOSS FAUCHEUSE',  bossId:'faucheuse' },
  { type:'boss_ruche',     label:'BOSS RUCHE',      bossId:'ruche' },
  { type:'boss_prisme',    label:'BOSS PRISME',     bossId:'prisme' },
  { type:'boss_kraken',    label:'BOSS KRAKEN',     bossId:'kraken' },
  { type:'boss_eclipse',   label:'BOSS ECLIPSE',    bossId:'eclipse' },
  { type:'boss_hydre',     label:'BOSS HYDRE',      bossId:'hydre' },
  // boss de fin d'ordre autonomes (modules src/bosses/*.js) : comptés à leur mort par bestiaryBossKill
  { type:'boss_meteo', label:'LA METEO', tex:'mtSheet', frame:0, finalBoss:true },
  { type:'boss_araignee', label:'ARAIGNEE DE TRI', tex:'arSheet', frame:0, finalBoss:true },
  { type:'boss_reacteur', label:'LE REACTEUR', tex:'rxSheet', frame:0, finalBoss:true },
  { type:'boss_anneau', label:"L'ANNEAU", tex:'anSheet', frame:0, finalBoss:true },
  { type:'boss_pdg', label:'LE PDG', tex:'pdSheet', frame:0, finalBoss:true },
  { type:'boss_crabe', label:'LE CRABE A SCIES', tex:'w2Crabe', frame:0, flipY:true, finalBoss:true },
  { type:'boss_incinerateur', label:"L'INCINERATEUR", tex:'w2Incinerateur', frame:0, flipY:true, finalBoss:true },
  { type:'boss_benne', label:'LA BENNE FOLLE', tex:'w2Benne', frame:0, flipY:true, finalBoss:true },
  { type:'boss_broyeur', label:'LE BROYEUR', tex:'w2Broyeur', frame:0, flipY:true, finalBoss:true },
  { type:'boss_reparateur', label:'LE REPARATEUR EN CHEF', tex:'w2Reparateur', frame:0, flipY:true, finalBoss:true },
  // monde 3 : mobs (enemies/w3-mobs.js) et boss (bosses/w3.js), mêmes noms que W3_TXT (data/w3-data.js)
  { type:'w3araignee', label:'ARAIGNEE FOSSOYEUSE', tex:'w3a_araignee', frame:0 },
  { type:'w3radie', label:'LE RADIE', tex:'w3a_radie', frame:0 },
  { type:'w3huissier', label:'LES HUISSIERS', tex:'w3a_huissiers', frame:0 },
  { type:'w3forfait', label:'FORFAIT OBSEQUES', tex:'w3a_forfait', frame:0 },
  { type:'w3forfaitMini', label:'OPTION DU FORFAIT', tex:'w3a_forfait', frame:0 },
  { type:'w3embaumeur', label:'L\'EMBAUMEUR', tex:'w3a_embaumeur', frame:0 },
  { type:'w3porte', label:'PORTE-CERCUEIL', tex:'w3a_porte', frame:0 },
  { type:'boss_greffier', label:'LE GREFFIER', tex:'w3t_greffier', frame:0, finalBoss:true },
  { type:'boss_coffre', label:'LE COFFRE SCELLE', tex:'w3t_coffre', frame:0, finalBoss:true },
  { type:'boss_ossuaire', label:'L\'OSSUAIRE', tex:'w3t_ossuaire', frame:0, finalBoss:true },
  { type:'boss_balance', label:'LA BALANCE', tex:'w3t_balance', frame:0, finalBoss:true },
  { type:'boss_orgue', label:'L\'ORGUE FUNEBRE', tex:'w3t_orgue', frame:0, finalBoss:true },
  { type:'boss_faucheuse3', label:'LA FAUCHEUSE', tex:'w3t_faucheuse3', frame:0, finalBoss:true },
];

// compte la mort d'un boss autonome (ils ne passent pas par killEnemy) : clé `boss_<id>`, enregistrée avec le reste du bestiaire
function bestiaryBossKill(scene, id){ const k = 'boss_' + id; scene.bestiary.kills[k] = (scene.bestiary.kills[k] || 0) + 1; scene.bestiaryDirty = true; }
