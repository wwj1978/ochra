# Ochra

Dostępny design system i zestaw startowy dla stron na Cloudflare Pages, zaprojektowany do pracy z agentem AI.

[English](README.md)

## Co dostajesz

- Stronę-wizytówkę: linki, kontakt, 404, mapę strony, `robots.txt`, `llms.txt`, opcjonalnie vCard
- Jeden lub więcej języków
- Jasny i ciemny motyw z jednego pliku marki; build zatrzymuje się przy zbyt niskim kontraście
- Fonty z własnej domeny, bez śledzenia, restrykcyjne CSP
- Walidację danych, audyt HTML przy każdym buildzie i testy w przeglądarce, aktualizowane razem z paczką
- Instrukcję, według której agent AI potrafi przygotować stronę

## Start z agentem

1. Załóż puste repozytorium i otwórz je w swoim agencie.
2. Wklej [`prompts/new-site.pl.md`](prompts/new-site.pl.md) i odpowiedz na pytania.

## Start ręczny

Wymaga Node 24.

```sh
npm exec --yes --package=https://github.com/wwj1978/ochra/archive/refs/tags/v1.0.0-alpha.3.tar.gz -- ochra init .
npm install
npm run dev
```

Pełna dokumentacja (po angielsku) jest w katalogu [docs/](docs/).

Licencja: [MIT](LICENSE).
