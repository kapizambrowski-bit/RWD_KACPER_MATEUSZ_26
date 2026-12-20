# VoltPC – Projekt zaliczeniowy RWD (Kacper & Mateusz)

Responsywny serwis internetowy sklepu komputerowego i pracowni montażowej **VoltPC** wykonany w ramach przedmiotu *Responsive Web Design (NST)*.

- **Podgląd online (GitHub Pages):** https://kapizambrowski-bit.github.io/RWD_KACPER_MATEUSZ_26/
- **Technologia:** HTML5, CSS3 (`style.css`), Bootstrap 5.3.3 (CDN), Bootstrap Icons 1.11.3 (CDN), Google Fonts (`Lora`, `Inter`), czysty JavaScript (`script.js`).

## Struktura serwisu (11 podstron)

| Plik | Zawartość | Schema.org |
|---|---|---|
| `index.html` | Strona główna: hero, pasek zaufania, polecane zestawy PC, konfigurator, O nas / FAQ, zajawki poradników | `ComputerStore` |
| `sklep.html` | Katalog 12 gotowych zestawów PC z filtrami (6 kryteriów), sortowaniem i paginacją | `ComputerStore` |
| `produkt.html` | Karta zestawu VoltPC Apex: galeria miniatur, ocena, warianty, ilość, zakładki (Opis/Parametry/Opinie), polecane zestawy | `Product` |
| `koszyk.html` | Koszyk zakupowy (`table-responsive`), kod rabatowy `VOLTPC2026` (-5%, `input-group`), podsumowanie | `ComputerStore` |
| `zamowienie.html` | Formularz danych odbiorcy, 3 metody dostawy, 4 metody płatności, faktura na firmę, podsumowanie | `ComputerStore` |
| `konto.html` | Panel klienta: menu konta, alert statusu zamówienia, tabela zamówień, zapisane zestawy, edycja danych i adresu | `ComputerStore` |
| `blog.html` | Baza 16 poradników sprzętowych z wyszukiwarką, filtrami kategorii, polecanymi wpisami i paginacją | `ComputerStore` |
| `single.html` | Pełny artykuł poradnikowy z tabelą, cytatem, tagami, notką o autorze i komentarzami | `BlogPosting` |
| `kontakt.html` | Dane kontaktowe, formularz zapytania/wyceny PC, mapa Google (`ratio-16x9`) | `ComputerStore` |
| `polityka-prywatnosci.html` | Informacje RODO i zasady plików cookies | `ComputerStore` |
| `404.html` | Strona błędu 404 z nawigacją powrotną | `ComputerStore` |

## Zasady projektu i jakość
- Spójna paleta z `:root` w `style.css` (`#1d3557`, `#457b9d`, `#b5172b`, `#222222`), kontrast WCAG AA ≥ 4,5:1.
- Minimalny obszar dotyku `44 × 44 px` dla przycisków, linków nawigacji i paginacji.
- Lokalne, zoptymalizowane zasoby graficzne w katalogu `img/` oraz ikona `img/favicon.svg`.
- Dokument z regułami spójności: `ZASADY_PROJEKTU.md`.
