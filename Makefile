# Makefile do ARA 445 Costura — detector front/back local em TypeScript.
# Node 22+ com type stripping nativo: sem build, sem dependências.

.PHONY: build test demo scan grafico serve clean

build:
	./bin/ara445 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara445 demo

scan:
	./bin/ara445 scan $(PASTA)

grafico:
	./bin/ara445 grafico > assets/grafico.svg

serve:
	./bin/ara445 serve

clean:
	rm -rf node_modules dist
