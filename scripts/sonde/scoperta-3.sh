set +e
node scripts/tos-massivo.mjs "Lexroom=lexroom.ai;Dpway=dpway.it;Digital Pills=digitalpills.it;Strategic Management Partners=strategicmp.it;Kampaay=kampaay.com;Tuidi=tuidi.ai;Mainstreaming=mainstreaming.tv;Dos Design=dos.design;Digitouch=gruppodigitouch.it;Revolv Space=revolvspace.com;Exelab=exelab.it;Compri=compri.it;Eoliann=eoliann.com;Reportaid=reportaid.it;Alma=getalma.eu"
node scripts/verifica.mjs --censimento "Lexroom,Dpway,Digital Pills,Strategic Management Partners,Kampaay,Tuidi,Mainstreaming,Dos Design,Digitouch,Revolv Space,Exelab,Compri,Eoliann,Reportaid,Alma"
