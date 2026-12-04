// SILNIK: stale, dane pokojow i czyste reguly. Bez console.log i bez stanu globalnego.
 export const MAKS_ENERGIA: number = 10;

export interface Pokoj {
  id: number;
  nazwa: string;
}

export const POKOJE: Pokoj[] = [
  { id: 1, nazwa: "Recepcja" },
  { id: 2, nazwa: "Magazyn" },
  { id: 3, nazwa: "Serwerownia" },
  { id: 4, nazwa: "Wyjscie" },
  { id: 5, nazwa: "Kaszubownia" }
];

export interface Stan_gry {
  pokoj: number;
  energia: number;
  karta: boolean;
  bezpiecznik: boolean;
  zasilanie: boolean;
  koniec: boolean;
  wygrana: boolean;
  kaszubowanie: boolean;
}

export const DOSTEPNE_KOMENDY =[
  "lewo",
  "prawo",
  "karta",
  "bezpiecznik",
  "napraw",
  "wyjdz",
  "kaszubuj",
] as const;

export type Komenda=(typeof DOSTEPNE_KOMENDY)[number];

export interface Wynik {
  stan: Stan_gry;
  komunikat: string;
}

export type ZmianyStanu = Partial<Stan_gry>;

interface Sukces_reguly {
  sukces: true;
  zmiany: ZmianyStanu;
  komunikat: string;
}
interface Odmowa_reguly {
  sukces: false;
  komunikat: string;
}

type RezultatReguly=Sukces_reguly | Odmowa_reguly;


 export function stanPoczatkowy(): Stan_gry {
  return {
    pokoj: 1,
    energia: MAKS_ENERGIA,
    karta: false,
    bezpiecznik: false,
    zasilanie: false,
    koniec: false,
    wygrana: false,
    kaszubowanie: false
  };
}

export function znajdzPokoj(id: number): Pokoj | undefined {
    return POKOJE.find((p) => p.id === id);
}

export function czyKomenda(wartosc: string): wartosc is Komenda{
  return(
    DOSTEPNE_KOMENDY as readonly string[]
  ).includes(wartosc);
}

// Odmowa oddaje wejsciowy obiekt bez zmian i bez kosztu.
function wynikOdmowy(stan: Stan_gry , komunikat: string): Wynik {
  return {stan, komunikat};
}

// Jedyna sciezka sukcesu: tu naliczany jest koszt i rozstrzygany koniec gry.
function wynikSukcesu(stan: Stan_gry, zmiany: ZmianyStanu, komunikat: string): Wynik {
  const nowy: Stan_gry = { ...stan, ...zmiany, energia: stan.energia - 1 };
  if (nowy.wygrana) {
    nowy.koniec = true;
    const final = nowy.kaszubowanie
      ? " WYGRANA! Drzwi otwarte. Filip krzyczy za Toba: \"Do widzenio!\""
      : " WYGRANA! Drzwi otwarte.";
    return { stan: nowy, komunikat: komunikat + final };
  }
  if (nowy.energia === 0) {
    nowy.koniec = true;
    return { stan: nowy, komunikat: komunikat + " PRZEGRANA. Zasilanie awaryjne padlo." };
  }
  return { stan: nowy, komunikat: komunikat + " Pozostala energia: " + nowy.energia + "." };
}

function wykonajRegule(stan: Stan_gry,komenda: string): RezultatReguly{
   switch (komenda) {
    case "lewo":
    case "prawo": {
      const cel = stan.pokoj + (komenda === "prawo" ? 1 : -1);

      const pokojCel = znajdzPokoj(cel);

      if (!pokojCel) {
        return {sukces: false, komunikat: "Sciana. Ruch niewykonany, energia bez zmian.",};
      }

      return {sukces: true, zmiany: { pokoj: cel }, komunikat: "Wchodzisz: " + pokojCel.nazwa + ".",};
    }

    case "karta":
      if (stan.pokoj !== 1 || stan.karta) {
        return { sukces: false, komunikat: "Tutaj nie ma karty do zabrania.",};
      }

      return { sukces: true, zmiany: { karta: true }, komunikat: "Zabierasz karte.",};

    case "bezpiecznik":
      if (stan.pokoj !== 2 || stan.bezpiecznik || stan.zasilanie) {
        return { sukces: false, komunikat: "Tutaj nie ma bezpiecznika do zabrania.",};
      }

      return {sukces: true, zmiany: { bezpiecznik: true }, komunikat: "Zabierasz bezpiecznik.",};

    case "napraw":
      if ( stan.pokoj !== 3 || !stan.bezpiecznik ||stan.zasilanie) {
        return {sukces: false, komunikat: "Nie mozesz teraz naprawic zasilania.", };
      }

      return {sukces: true, zmiany: {bezpiecznik: false, zasilanie: true, },komunikat: "Montujesz bezpiecznik. Zasilanie zostalo przywrocone.",};

    case "wyjdz":
      if (stan.pokoj !== 4 || !stan.karta || !stan.zasilanie) {
        return {sukces: false, komunikat: "Nie mozesz jeszcze otworzyc wyjscia.",};
      }

      return {sukces: true, zmiany: { wygrana: true }, komunikat: "Otwierasz drzwi i uciekasz z serwerowni!",};

    case "kaszubuj":
      if (stan.pokoj !== 5) {
        return {sukces: false, komunikat: "Tu nikt nie kaszubuje.",};
      }

      if (stan.kaszubowanie) {
        return {sukces: false, komunikat: "Filip juz Cie nauczyl, wystarczy na dzis.",};
      }

      return {sukces: true, zmiany: { kaszubowanie: true }, komunikat: "Filip Jazewicz wstaje od stolu: \"Witojtaz! Jo jem Filip. Godoj ze mna: 'To je wszetko nasze, kaszebsczé!'\" Powtarzasz. Filip jest dumny jak tabakiera." };

    default:
      return {sukces: false, komunikat: "Nieznana komenda. Uzyj: lewo, prawo, karta, bezpiecznik, napraw, wyjdz, kaszubuj.",};
  }
}

 export function przejscie(stanPrzed: Stan_gry, komenda: string): Wynik {
  if (stanPrzed.koniec) {
    return wynikOdmowy(stanPrzed, "Gra jest zakonczona. Uzyj resetu.");
  }
    const rezultat = wykonajRegule(stanPrzed, komenda);

  if (!rezultat.sukces) {
    return wynikOdmowy(stanPrzed, rezultat.komunikat);
  }

  return wynikSukcesu(
    stanPrzed,
    rezultat.zmiany,
    rezultat.komunikat
  );
 }

// Walidator stanu z importu: typy, zakresy i zaleznosci z 02_TECH.
export function czyStan(wartosc: unknown): wartosc is Stan_gry {
  if (wartosc === null || typeof wartosc !== "object" || Array.isArray(wartosc)) {
    return false;
  }

  const stan = wartosc as Record<string, unknown>;

  if (typeof stan.pokoj !== "number" || !Number.isInteger(stan.pokoj) || !znajdzPokoj(stan.pokoj)) {
    return false;
  }

  if (typeof stan.energia !== "number" || !Number.isInteger(stan.energia) || stan.energia < 0 || stan.energia > MAKS_ENERGIA) {
    return false;
  }

  const flagi = [
    "karta",
    "bezpiecznik",
    "zasilanie",
    "koniec",
    "wygrana",
    "kaszubowanie",
  ] as const;

  for (const pole of flagi) {
    if (typeof stan[pole] !== "boolean") {
      return false;
    }
  }

  if (stan.bezpiecznik && stan.zasilanie) {
    return false;
  }

  if (
    stan.wygrana &&
    !(stan.pokoj === 4 && stan.karta && stan.zasilanie)
  ) {
    return false;
  }

  if (
    stan.koniec !==
    (stan.wygrana || stan.energia === 0)
  ) {
    return false;
  }

  return true;
}