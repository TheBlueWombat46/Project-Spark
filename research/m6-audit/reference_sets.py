"""Hand-picked support cards from the representative decklists read in M6 research (16-17 Dec 2026).
Each set lists cards a player would count as support for that strategy. Used to estimate recall."""
REF = {
 "Goblins": ["Beetleback Chief","Mogg War Marshal","Siege-Gang Commander","Legion Warboss","Krenko, Tin Street Kingpin","Goblin King","Goblin Chieftain","Goblin Warchief","Goblin Matron","Goblin Recruiter","Conspicuous Snoop","Moggcatcher","Goblin Ringleader","Gempalm Incinerator","Goblin War Strike","Krenko's Command","Muxus, Goblin Grandee","Pashalik Mons","Goblin Sharpshooter","Skirk Prospector"],
 "Tokens": ["Beetleback Chief","Mogg War Marshal","Siege-Gang Commander","Siege-Gang Lieutenant","Legion Warboss","Krenko, Tin Street Kingpin","Krenko's Command","Pashalik Mons","Goblin Instigator","Warren Instigator","Young Pyromancer","Hanweir Garrison","Goblin Rabblemaster","Dragon Fodder","Hordeling Outburst","Empty the Warrens","Tempt with Vengeance","Bloodline Keeper","Anointed Procession","Avenger of Zendikar"],
 "Aristocrats": ["Goblin Bombardment","Skullclamp","Cruel Celebrant","Indulgent Aristocrat","Ashnod's Altar","Goblin Sharpshooter","Phyrexian Altar","Cordial Vampire"],
 "Lands": ["Lotus Cobra","Azusa, Lost but Seeking","Oracle of Mul Daya","Burgeoning","Exploration","Khalni Heart Expedition","Rampaging Baloths","Avenger of Zendikar","Cultivate","Kodama's Reach","Skyshroud Claim","Sakura-Tribe Scout","Scapeshift","Crop Rotation","Splendid Reclamation","Grow from the Ashes","Tatyova, Benthic Druid"],
 "Stax": ["Thalia, Guardian of Thraben","Thalia, Heretic Cathar","Archon of Emeria","Spelltithe Enforcer","Windborn Muse","Hushbringer","Aura of Silence","Sphere of Resistance","Stasis","Winter Orb","Static Orb","Torpor Orb","Blind Obedience","Authority of the Consuls","Reidane, God of the Worthy","Grand Arbiter Augustin IV","Esper Sentinel","Smothering Tithe"],
 "Blink": ["Ephemerate","Eerie Interlude","Ghostly Flicker","Momentary Blink","Cloudshift","Flickerwisp","Deadeye Navigator","Venser, the Sojourner","The Eternal Wanderer","Teleportation Circle","Conjurer's Closet","Lae'zel's Acrobatics","Charming Prince","Brago, King Eternal","Thassa, Deep-Dwelling"],
 "Group hug": ["Alliance of Arms","Forbidden Orchard","Genesis Chamber","Hunted Phantasm","Mercy Killing","Seed the Land","Sylvan Offering","Akroan Horse","Selvala, Explorer Returned","Questing Phelddagrif","Phelddagrif"] ,
 "Targeted spells (Zada)": ["Rush of Adrenaline","Brute Force","Expedite","Balduvian Rage","Crimson Wisps","Run Amok","Fists of Flame","Kick in the Door","Reckless Charge","Maximize Velocity","Renegade Tactics","Twinflame"],
}

# Removed after review (my reference errors): Jeska's Will, Chain Reaction (cannot target only Zada); Rhystic Study, Smothering Tithe (tax, not group hug);
# Benefactor's Draught (benefits you); Malakir Bloodwitch, Purphoros (drain/ETB payoffs, not sacrifice).
