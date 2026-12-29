# Compila e monta saida/ (o que o instalador leva), dist/pacote.zip, dist/versao.json e o instalador.
set -e; V=$(node -p "require('./novidades.json').v"); sh build.sh
node -e 'const fs=require("fs"),n=require("./novidades.json");fs.writeFileSync("pacote/widgets/painel/versao.json",JSON.stringify({v:n.v,novidades:n.novidades}))'
rm -rf saida dist instalador/saida; mkdir -p saida/pacote dist
cp -r pacote/widgets pacote/themes saida/pacote/; cp instalador/*.ps1 saida/; cp LICENSE saida/
(cd saida && zip -qr -X ../dist/pacote.zip . -x instala.ps1)
SHA=$(sha256sum dist/pacote.zip | cut -d' ' -f1 | tr a-f A-F) node -e 'const fs=require("fs"),n=require("./novidades.json");fs.writeFileSync("dist/versao.json",JSON.stringify({v:n.v,sha256:process.env.SHA,novidades:n.novidades}))'
cp -r saida instalador/saida; (cd instalador && makensis -V2 -INPUTCHARSET UTF8 -DVERSAO="$V" instalador.nsi); mv instalador/Instalar-Nosso-Visual.exe dist/; rm -rf instalador/saida; ls -la dist
