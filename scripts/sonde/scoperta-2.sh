set +e
node scripts/tos-massivo.mjs "Leaf Space=leaf.space;TheFork=thefork.it;Nebuly=nebuly.com;Mia-Platform=mia-platform.eu;Irideos=irideos.it;Cortilia=cortilia.it"
node scripts/verifica.mjs --censimento "Leaf Space,TheFork,Nebuly,Mia-Platform,Irideos,Cortilia"
