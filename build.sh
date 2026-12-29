set -e; for w in notch painel; do npx esbuild src/$w.js --bundle --minify --format=esm --target=chrome120 --loader:.gs=text --outfile=pacote/widgets/$w/index.js; done
