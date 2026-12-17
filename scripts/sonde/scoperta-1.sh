set +e
node scripts/tos-massivo.mjs "Octopus Energy Italia=octopusenergy.it;Amplifon=amplifon.com;Agile Lab=agilelab.it;WPP Media=wppmedia.com;Méthode=methode.it;TrueLayer=truelayer.com;Boston Scientific=bostonscientific.com;Primark=primark.com;Willis Towers Watson=wtwco.com;Danfoss Italia=danfoss.com;Sanofi Italia=sanofi.com;Club Med=clubmed.it;H&M=hm.com;Sorgenia=sorgenia.it;Nexi=nexigroup.com;Duferco Energia=dufercoenergia.com;Centro Cardiologico Monzino=cardiologicomonzino.it;Indra Italia=indracompany.com;Banco BPM=gruppo.bancobpm.it;Mediobanca=mediobanca.com"
node scripts/verifica.mjs --censimento "Octopus Energy Italia,Amplifon,Agile Lab,WPP Media,Méthode,TrueLayer,Boston Scientific"
node scripts/verifica.mjs sources/prova-scoperta-1.json
