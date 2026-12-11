/* KOPIA ZGODNOŚCI (RejClass → ClassHub): stary adres pliku musi działać, dopóki
   na Vercelu stoi poprzednie wdrożenie (limit 100 deployów/dobę). Usunąć ten plik
   po wdrożeniu /classhub i przełączeniu stron-przekierowań. */
/* Autorskie opracowanie według zakresu rozdziału 2, NOWA Biologia na czasie 1, ZP (2024). */
window.REJCLASS_BIOLOGY = [
 {id:'bio2-1',number:'2.1',title:'Skład chemiczny organizmów',short:'Pierwiastki i związki',intro:'Życie zaczyna się od pierwiastków, z których powstają związki budujące komórki.',points:[
  ['Pierwiastki biogenne','C, H, O, N, P i S (węgiel, wodór, tlen, azot, fosfor, siarka) budują najważniejsze związki organiczne. Skrót do zapamiętania: CHONPS.'],
  ['Makro- i mikroelementy','Podział dotyczy ilości w organizmie, nie ważności. Makroelementy występują w większej ilości; mikroelementy w śladowej, ale też są niezbędne.'],
  ['Przykłady i rola','Wapń buduje kości i zęby, magnez jest składnikiem chlorofilu, żelazo uczestniczy w transporcie tlenu w hemoglobinie, a jod jest potrzebny do wytwarzania hormonów tarczycy.'],
  ['Związki w organizmie','Nieorganiczne to m.in. woda i sole mineralne; organiczne to m.in. węglowodany, lipidy, białka i kwasy nukleinowe.']],takeaway:'Mikroelement nie znaczy „mało ważny” — chodzi o ilość.',questions:[
  {q:'Który zestaw zawiera wyłącznie pierwiastki biogenne?',choices:['C, H, O, N, P, S','Ca, Fe, I, Na, K, Mg','C, Fe, I, Na, Cl, K'],answer:0,why:'Pierwiastki biogenne oznaczamy skrótem CHONPS.'},
  {q:'Co odróżnia mikroelement od makroelementu?',choices:['Mikroelement nigdy nie jest potrzebny','Jego udział ilościowy w organizmie','Występowanie wyłącznie w roślinach'],answer:1,why:'Mikroelementy są potrzebne w małych ilościach, ale są ważne.'},
  {q:'Który pierwiastek jest składnikiem hemoglobiny?',choices:['Jod','Żelazo','Wapń'],answer:1,why:'Żelazo w hemoglobinie umożliwia wiązanie tlenu.'}]},
 {id:'bio2-2',number:'2.2',title:'Znaczenie wody dla organizmów',short:'Woda i jej właściwości',intro:'Budowa cząsteczki wody tłumaczy wiele jej ważnych właściwości.',points:[
  ['Polarna cząsteczka','Ładunek w cząsteczce H₂O jest rozłożony nierównomiernie. Dzięki temu między cząsteczkami mogą powstawać wiązania wodorowe.'],
  ['Rozpuszczanie i transport','Woda jest dobrym rozpuszczalnikiem wielu substancji jonowych i polarnych. Ułatwia transport składników w krwi, limfie czy sokach roślinnych oraz przebieg reakcji.'],
  ['Stabilna temperatura','Woda wolno zmienia temperaturę, bo ma duże ciepło właściwe. Parowanie odbiera ciepło — tak pocenie pomaga chłodzić ciało.'],
  ['Spójność i lód','Spójność cząsteczek i napięcie powierzchniowe pomagają np. utrzymać słup wody w roślinach. Lód ma mniejszą gęstość niż ciekła woda, więc unosi się na powierzchni.']],takeaway:'Właściwość → skutek: parowanie zużywa ciepło, więc chłodzi organizm.',questions:[
  {q:'Dlaczego pot chłodzi skórę?',choices:['Woda podczas parowania pobiera ciepło','Woda sama wytwarza zimno','Pot zatrzymuje parowanie'],answer:0,why:'Odparowanie wody wymaga energii pobranej z otoczenia, m.in. ze skóry.'},
  {q:'Dlaczego lód pływa po wodzie?',choices:['Jest bardziej gęsty od wody','Ma mniejszą gęstość od ciekłej wody','Nie zawiera cząsteczek wody'],answer:1,why:'Struktura lodu sprawia, że ma mniejszą gęstość.'},
  {q:'Co łączy sąsiednie cząsteczki wody?',choices:['Wiązania wodorowe','Wiązania peptydowe','Wiązania glikozydowe'],answer:0,why:'Pomiędzy cząsteczkami wody powstają wiązania wodorowe.'}]},
 {id:'bio2-3',number:'2.3',title:'Węglowodany — budowa i znaczenie',short:'Cukry proste i złożone',intro:'Sacharydy są m.in. źródłem energii, materiałem zapasowym i budulcem.',points:[
  ['Cukry proste','Monosacharydy to pojedyncze jednostki, np. glukoza i fruktoza. Glukoza jest ważnym źródłem energii dla komórek.'],
  ['Dwucukry','Dwa cukry proste tworzą dwucukier. Przykłady: sacharoza (glukoza + fruktoza), laktoza (glukoza + galaktoza) i maltoza (dwie glukozy).'],
  ['Wielocukry','Skrobia jest materiałem zapasowym roślin, glikogen — zwierząt i grzybów. Celuloza buduje ściany komórkowe roślin, a chityna m.in. ściany komórkowe grzybów.'],
  ['Wykrywanie skrobi','Płyn Lugola w obecności skrobi przyjmuje granatowe lub ciemnoniebieskie zabarwienie. Wynik warto porównać z próbą kontrolną.']],takeaway:'Skrobia — zapas roślin; glikogen — zapas zwierząt i grzybów; celuloza — ściana roślin.',questions:[
  {q:'Który wielocukier jest materiałem zapasowym roślin?',choices:['Celuloza','Skrobia','Chityna'],answer:1,why:'Rośliny magazynują zapasy w postaci skrobi.'},
  {q:'Który cukier buduje ścianę komórkową roślin?',choices:['Celuloza','Glikogen','Laktoza'],answer:0,why:'Celuloza pełni funkcję budulcową w ścianie komórkowej roślin.'},
  {q:'Co sugeruje granatowa barwa po dodaniu płynu Lugola?',choices:['Obecność skrobi','Obecność DNA','Obecność tłuszczu'],answer:0,why:'Płyn Lugola barwi skrobię na ciemnoniebiesko / granatowo.'}]},
 {id:'bio2-4',number:'2.4',title:'Białka — budulec życia',short:'Aminokwasy i funkcje',intro:'Białka są zbudowane z aminokwasów i wykonują w organizmie wiele różnych zadań.',points:[
  ['Z czego powstają?','Aminokwasy łączą się wiązaniami peptydowymi w łańcuchy. Kolejność aminokwasów wpływa na strukturę i właściwości białka.'],
  ['Proste i złożone','Białka proste składają się z aminokwasów; białka złożone zawierają również część niebiałkową. Przykładem białka złożonego jest hemoglobina.'],
  ['Funkcje','Budulcowa — kolagen i keratyna; transportowa — hemoglobina; obronna — przeciwciała; katalityczna — enzymy białkowe; ruchowa — aktyna i miozyna.'],
  ['Kształt ma znaczenie','Przestrzenne ułożenie łańcucha umożliwia wykonywanie określonej funkcji. Zmiana kształtu może zaburzyć jego działanie.']],takeaway:'Aminokwasy → wiązania peptydowe → łańcuch białkowy → określona funkcja.',questions:[
  {q:'Jakie wiązanie łączy aminokwasy w łańcuchu białka?',choices:['Peptydowe','Wodorowe wyłącznie między aminokwasami','Glikozydowe'],answer:0,why:'Aminokwasy w łańcuchu są połączone wiązaniami peptydowymi.'},
  {q:'Jaką funkcję pełni hemoglobina?',choices:['Transportową — pomaga przenosić tlen','Zapasową — magazynuje skrobię','Buduje ścianę roślinną'],answer:0,why:'Hemoglobina w krwinkach czerwonych transportuje tlen.'},
  {q:'Która para białek uczestniczy w ruchu mięśni?',choices:['Aktyna i miozyna','Skrobia i glikogen','DNA i RNA'],answer:0,why:'Aktyna i miozyna współdziałają w skurczu mięśni.'}]},
 {id:'bio2-5',number:'2.5',title:'Właściwości i wykrywanie białek',short:'Denaturacja i próby',intro:'Kształt białka i sposób jego zachowania w roztworze można zmienić czynnikami fizycznymi lub chemicznymi.',points:[
  ['Denaturacja','Naruszenie przestrzennej struktury białka, często nieodwracalne. Może być wywołane m.in. wysoką temperaturą, alkoholem, silnymi kwasami lub solami metali ciężkich.'],
  ['Koagulacja i wysalanie','Koagulacja to łączenie cząstek koloidu w większe skupiska. Wysalanie solami metali lekkich może być odwracalne po usunięciu soli; nie każda koagulacja jest odwracalna.'],
  ['Próba biuretowa','W środowisku zasadowym jony miedzi(II) reagują z wiązaniami peptydowymi. Dodatni wynik to fioletowe zabarwienie roztworu.'],
  ['Myśl jak badacz','Próba kontrolna pozwala porównać wynik z sytuacją bez badanego białka. Doświadczenia z odczynnikami wykonuje się tylko pod opieką nauczyciela.']],takeaway:'Denaturacja zmienia strukturę przestrzenną; koagulacja dotyczy łączenia cząstek.',questions:[
  {q:'Co oznacza denaturacja białka?',choices:['Naruszenie jego struktury przestrzennej','Zawsze rozbicie wszystkich wiązań peptydowych','Powstawanie glukozy'],answer:0,why:'Denaturacja zmienia strukturę przestrzenną, zwykle bez rozrywania łańcucha peptydowego.'},
  {q:'Jaką barwę daje dodatnia próba biuretowa?',choices:['Fioletową','Granatową charakterystyczną dla skrobi z płynem Lugola','Zieloną'],answer:0,why:'Fiolet świadczy o obecności wiązań peptydowych w badanej próbce.'},
  {q:'Po co potrzebna jest próba kontrolna?',choices:['By porównać wynik z układem odniesienia','By zmienić dwa czynniki jednocześnie','Żeby zawsze uzyskać wynik dodatni'],answer:0,why:'Kontrola pomaga ocenić, czy badany czynnik odpowiada za wynik.'}]},
 {id:'bio2-6',number:'2.6',title:'Lipidy — budowa i znaczenie',short:'Tłuszcze i błony',intro:'Lipidy to różnorodna grupa związków, zwykle słabo rozpuszczalnych w wodzie.',points:[
  ['Tłuszcze właściwe','Cząsteczka tłuszczu właściwego powstaje z glicerolu i trzech kwasów tłuszczowych. Jest wydajnym materiałem zapasowym.'],
  ['Nasycone i nienasycone','Kwasy nasycone nie mają wiązań podwójnych między atomami węgla; nienasycone mają co najmniej jedno. Tłuszcze roślinne często zawierają więcej kwasów nienasyconych.'],
  ['Funkcje','Tłuszcze pomagają magazynować energię, ograniczać utratę ciepła i chronić narządy. Fosfolipidy budują błony biologiczne; steroidy obejmują m.in. cholesterol i niektóre hormony.'],
  ['Dwie strony fosfolipidu','Część hydrofilowa oddziałuje z wodą, a hydrofobowe ogony jej unikają. Dzięki temu fosfolipidy mogą tworzyć dwuwarstwę w środowisku wodnym.']],takeaway:'Tłuszcz właściwy: glicerol + 3 kwasy tłuszczowe. Fosfolipid pomaga budować błonę.',questions:[
  {q:'Z czego powstaje tłuszcz właściwy?',choices:['Glicerol i trzy kwasy tłuszczowe','Aminokwasy i woda','Glukoza i fruktoza'],answer:0,why:'Tłuszcz właściwy zawiera glicerol połączony z trzema kwasami tłuszczowymi.'},
  {q:'Które lipidy są ważnym składnikiem błon komórkowych?',choices:['Fosfolipidy','Skrobia','Glikogen'],answer:0,why:'Fosfolipidy mogą tworzyć dwuwarstwę błony.'},
  {q:'Co wyróżnia kwas tłuszczowy nienasycony?',choices:['Co najmniej jedno wiązanie podwójne między atomami węgla','Brak atomów węgla','Wyłącznie wiązania pojedyncze między atomami węgla'],answer:0,why:'Nienasycenie oznacza obecność co najmniej jednego wiązania podwójnego C=C.'}]},
 {id:'bio2-7',number:'2.7',title:'Budowa i funkcje kwasów nukleinowych',short:'DNA i RNA',intro:'Kwasy nukleinowe pomagają przechowywać, przekazywać i odczytywać informację genetyczną.',points:[
  ['Nukleotyd','Składa się z cukru, reszty fosforanowej i zasady azotowej. Nukleotydy łączą się w łańcuchy kwasów nukleinowych.'],
  ['DNA','Zawiera deoksyrybozę i zasady A, T, C, G. Zwykle tworzy podwójną helisę. A łączy się z T, a C z G; DNA przechowuje informację genetyczną.'],
  ['RNA','Zawiera rybozę i zasady A, U, C, G. Zwykle jest jednoniciowy; różne rodzaje RNA uczestniczą m.in. w syntezie białek. Zamiast tyminy występuje w nim uracyl.'],
  ['Porównanie','DNA: deoksyryboza, tymina, zwykle dwie nici. RNA: ryboza, uracyl, zwykle jedna nić. „Zwykle” jest ważne — istnieją wyjątki.']],takeaway:'DNA: T i deoksyryboza. RNA: U i ryboza. W DNA pary zasad to A–T oraz C–G.',questions:[
  {q:'Która zasada występuje w RNA zamiast tyminy?',choices:['Uracyl','Guanina','Cytozyna'],answer:0,why:'W RNA zamiast tyminy znajduje się uracyl.'},
  {q:'Z czego składa się nukleotyd?',choices:['Cukier, reszta fosforanowa i zasada azotowa','Trzy kwasy tłuszczowe i glicerol','Dwa aminokwasy i woda'],answer:0,why:'Nukleotyd ma cukier, resztę fosforanową oraz zasadę azotową.'},
  {q:'Która para zasad jest prawidłowa dla DNA?',choices:['A–T i C–G','A–U i C–T','A–C i T–G'],answer:0,why:'W DNA adenina łączy się z tyminą, a cytozyna z guaniną.'}]}
];
