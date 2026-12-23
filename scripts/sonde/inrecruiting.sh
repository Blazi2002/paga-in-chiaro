UA='PagaInChiaroBot/1.0 (+https://pagainchiaro.it/; contatto: pagainchiaro.contatti@gmail.com)'
for u in https://mediobanca.intervieweb.it/annunci/it/career https://gruppobancobpm.intervieweb.it/access/it/career https://www.exprivia.it/people-innovation/people-career/ https://lutech.group/it/careers/careers; do echo "=== $u"; curl -sL -A "$UA" "$u" | grep -oiE '(https?:)?//[a-z0-9.-]*(intervieweb|inrecruiting)[^"'"'"' <>]*' | sort | uniq -c | sort -rn | head -12; sleep 2; done
echo "=== robots"; curl -s -A "$UA" https://mediobanca.intervieweb.it/robots.txt | head -20
