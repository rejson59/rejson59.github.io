/* KOPIA ZGODNOŚCI (RejClass → ClassHub): stary adres pliku musi działać, dopóki
   na Vercelu stoi poprzednie wdrożenie (limit 100 deployów/dobę). Usunąć ten plik
   po wdrożeniu /classhub i przełączeniu stron-przekierowań. */
/* Autorskie objaśnienia do działu „Chemiczne podstawy życia”. Nie są kopią podręcznika. */
window.REJCLASS_BIOLOGY_NOTES = {
 'bio2-1': {
  definitions:[
   ["Atom","Bardzo mała cząstka, z której zbudowana jest materia."],
   ["Pierwiastek","Rodzaj atomów, np. węgiel lub tlen."],
   ["Związek chemiczny","Substancja zbudowana z atomów co najmniej dwóch różnych pierwiastków, np. woda."],
   ["Pierwiastki biogenne","Sześć pierwiastków szczególnie ważnych w budowie związków organizmów: C, H, O, N, P i S."],
   ["Makro- i mikroelementy","Pierwiastki występujące w organizmie w większej lub bardzo małej ilości. Obie grupy są ważne."],
   ["Hemoglobina","Białko w czerwonych krwinkach, które przenosi tlen."]],
  hook:'Pomyśl o organizmie jak o budowli: pierwiastki to składniki, z których powstają związki, a te tworzą komórki.',
  flow:['pierwiastki','związki chemiczne','komórki','organizm'],
  compare:{title:'Kto robi co? Cztery pierwiastki w praktyce',headers:['Pierwiastek','Do czego jest potrzebny?','Gdy go brakuje'],rows:[
   ['Wapń (Ca)','Buduje kości i zęby; uczestniczy w krzepnięciu krwi.','Długotrwały niedobór może osłabiać kości.'],
   ['Magnez (Mg)','Uczestniczy w pracy mięśni; w roślinach jest składnikiem chlorofilu.','Niedobór może powodować m.in. skurcze mięśni.'],
   ['Żelazo (Fe)','Jest składnikiem hemoglobiny, która transportuje tlen.','Niedobór może prowadzić do niedokrwistości.'],
   ['Jod (I)','Jest potrzebny do produkcji hormonów tarczycy.','Niedobór zaburza ich wytwarzanie.']]},
  everyday:{title:'Dlaczego składniki mineralne są ważne?',text:'Są potrzebne w różnej ilości: na przykład wapń należy do makroelementów, a żelazo i jod do mikroelementów. Nazwa nie oznacza, że jedne są „ważne”, a drugie „zbędne”.'},
  trap:'Nie myl pierwiastków biogennych z wszystkimi makroelementami: CHONPS to szczególna grupa, ale makroelementów jest więcej, np. wapń i magnez.',
  recall:[{q:'Wyjaśnij, dlaczego niedobór żelaza może utrudniać zaopatrywanie tkanek w tlen.',a:'Żelazo jest składnikiem hemoglobiny. Jego niedobór może ograniczać wytwarzanie hemoglobiny, a więc i transport tlenu przez krew.'},{q:'Czy mikroelement jest mniej potrzebny niż makroelement?',a:'Nie. Przedrostek „mikro” odnosi się do małej ilości występującej w organizmie, a nie do braku znaczenia.'}],
  exam:{q:'Uczeń twierdzi: „jod to mikroelement, więc nie jest potrzebny”. Jak obalisz to zdanie?',a:'Jod jest potrzebny do produkcji hormonów tarczycy. Mikroelementy występują w niewielkiej ilości, ale nadal mogą być niezbędne.'}
 },
 'bio2-2': {
  definitions:[
   ["Cząsteczka","Mała grupa połączonych atomów; cząsteczka wody zawiera dwa atomy wodoru i jeden tlenu."],
   ["Cząsteczka polarna","Ma nierównomiernie rozłożony ładunek: jedna jej część jest częściowo dodatnia, inna częściowo ujemna."],
   ["Wiązanie wodorowe","Słabe oddziaływanie, które może powstawać m.in. między cząsteczkami wody."],
   ["Rozpuszczalnik","Substancja, w której mogą rozpuszczać się inne substancje; woda jest rozpuszczalnikiem wielu z nich."],
   ["Ciepło właściwe","Miara tego, ile energii potrzeba, by ogrzać 1 kg substancji o jeden stopień Celsjusza."],
   ["Parowanie","Przemiana cieczy w gaz; wymaga energii pobieranej z otoczenia."]],
  hook:'Jedna cecha cząsteczki wody prowadzi do wielu skutków: jej polarność pomaga wyjaśnić i transport substancji, i utrzymywanie temperatury.',
  flow:['polarna cząsteczka','wiązania wodorowe','szczególne właściwości','rola w organizmie'],
  compare:{title:'Właściwość → konkretna korzyść',headers:['Właściwość','Co z niej wynika?','Przykład'],rows:[
   ['Dobry rozpuszczalnik','Wiele jonów i substancji polarnych może tworzyć roztwory wodne.','Substancje są transportowane m.in. w osoczu krwi.'],
   ['Duże ciepło właściwe','Woda ogrzewa się i stygnie stosunkowo wolno.','Temperatura środowiska wodnego zmienia się wolniej.'],
   ['Duże ciepło parowania','Odparowanie wody pochłania energię.','Parowanie potu odbiera ciepło skórze.'],
   ['Lód mniej gęsty niż woda','Lód unosi się na powierzchni.','Warstwa lodu ogranicza wychładzanie głębszej wody.']]},
  everyday:{title:'Z życia: dlaczego herbata stygnie?',text:'Woda oddaje ciepło otoczeniu, a jej parowanie też zabiera energię. To właśnie pobieranie energii podczas parowania wykorzystuje nasz organizm przy poceniu.'},
  trap:'„Woda rozpuszcza wszystko” to mit. Dobrze rozpuszcza wiele substancji polarnych i jonowych, ale tłuszcze na ogół nie rozpuszczają się w niej dobrze.',
  recall:[{q:'Jaki związek ma polarność wody z rozpuszczaniem soli?',a:'Polarne cząsteczki wody mogą oddziaływać z jonami i otaczać je, co pomaga wielu solom przejść do roztworu.'},{q:'Dlaczego zbiornik wodny nie zamarza od razu od dna?',a:'Woda ma największą gęstość w okolicach 4°C, więc chłodniejsza woda pozostaje bliżej powierzchni. Lód unosi się i ogranicza dalsze wychładzanie.'}],
  exam:{q:'Wyjaśnij, dlaczego parowanie potu zapobiega przegrzaniu organizmu.',a:'Parowanie wymaga energii, którą woda pobiera m.in. ze skóry. Skóra traci w ten sposób ciepło, więc organizm może się chłodzić.'}
 },
 'bio2-3': {
  definitions:[
   ["Węglowodany (cukry)","Grupa związków, które mogą m.in. dostarczać energii, magazynować ją lub budować komórki."],
   ["Cukier prosty","Pojedyncza jednostka cukru, np. glukoza lub fruktoza."],
   ["Dwucukier","Cukier zbudowany z dwóch połączonych jednostek cukrów prostych, np. sacharoza."],
   ["Wielocukier","Związek zbudowany z wielu połączonych jednostek cukrów prostych, np. skrobia."],
   ["Materiał zapasowy i budulcowy","Zapasowy służy jako zapas, a budulcowy tworzy elementy organizmu."],
   ["Płyn Lugola","Odczynnik pomagający wykryć skrobię: przy wyniku dodatnim pojawia się granatowa barwa."]],
  hook:'Węglowodany nie mają tylko jednego zadania: jedne szybko dostarczają energii, inne są magazynem albo materiałem budowlanym.',
  flow:['węglowodany','różna budowa','różne właściwości','energia / zapas / budowa'],
  compare:{title:'Trzy wielocukry, trzy różne zadania',headers:['Związek','Gdzie?','Najważniejsza funkcja'],rows:[
   ['Skrobia','Rośliny, np. ziemniak','Materiał zapasowy.'],
   ['Glikogen','Zwierzęta i grzyby; u człowieka m.in. wątroba i mięśnie','Materiał zapasowy.'],
   ['Celuloza','Ściany komórkowe roślin','Materiał budulcowy.'],
   ['Chityna','Ściany komórkowe grzybów i oskórek stawonogów','Materiał budulcowy.']]},
  everyday:{title:'Dlaczego ziemniak to dobry przykład?',text:'Bulwa magazynuje skrobię jako zapas. Obecność skrobi można wykazać płynem Lugola: wynik dodatni to ciemnoniebieskie lub granatowe zabarwienie.'},
  trap:'Nie każda substancja zbudowana z glukozy służy do magazynowania energii. Skrobia i celuloza mają różną budowę i pełnią różne funkcje.',
  recall:[{q:'Porównaj skrobię z glikogenem: co mają wspólnego i czym się różnią?',a:'Oba są materiałami zapasowymi. Skrobia jest charakterystyczna dla roślin, a glikogen dla zwierząt i grzybów.'},{q:'Jak odróżnić w badaniu próbkę ze skrobią od próbki bez skrobi?',a:'Po dodaniu płynu Lugola próbka ze skrobią zabarwia się na ciemnoniebiesko lub granatowo. Wynik porównuje się z próbą kontrolną.'}],
  exam:{q:'Roślina tworzy liść i magazynuje energię w nasionach. Przyporządkuj dwie funkcje: celuloza i skrobia.',a:'Celuloza jest składnikiem ścian komórkowych roślin — pełni funkcję budulcową. Skrobia pełni funkcję zapasową.'}
 },
 'bio2-4': {
  definitions:[
   ["Białko","Związek zbudowany z aminokwasów; może np. budować tkanki, transportować lub przyspieszać reakcje."],
   ["Aminokwas","Mała cząsteczka, z której powstają łańcuchy białkowe."],
   ["Wiązanie peptydowe","Połączenie między aminokwasami w łańcuchu białka."],
   ["Struktura przestrzenna","Trójwymiarowy kształt białka; pomaga mu wykonywać określone zadanie."],
   ["Enzym","Substancja przyspieszająca reakcję chemiczną w organizmie. Wiele enzymów to białka."],
   ["Hemoglobina","Białko w czerwonych krwinkach, które transportuje tlen."]],
  hook:'Białko to nie po prostu „budulec mięśni”: jego zadanie zależy od kolejności aminokwasów i od przestrzennego kształtu.',
  flow:['aminokwasy','wiązania peptydowe','łańcuch','kształt i funkcja'],
  compare:{title:'Białka w akcji',headers:['Przykład','Funkcja','Co robi?'],rows:[
   ['Kolagen, keratyna','Budulcowa','Kolagen występuje m.in. w ścięgnach, a keratyna we włosach i paznokciach.'],
   ['Hemoglobina','Transportowa','Przenosi tlen we krwi.'],
   ['Przeciwciała','Obronna','Rozpoznają określone antygeny i uczestniczą w odpowiedzi odpornościowej.'],
   ['Pepsyna','Enzymatyczna','Uczestniczy w trawieniu białek w żołądku.'],
   ['Aktyna i miozyna','Ruchowa','Uczestniczą m.in. w skurczu mięśni.']]},
  everyday:{title:'Od klocków do kształtu',text:'Łańcuch aminokwasów nie działa jak przypadkowy sznurek. Po utworzeniu określonej struktury białko może np. wiązać inne cząsteczki albo przyspieszać reakcję.'},
  trap:'Nie wszystkie białka są enzymami i nie wszystkie białka są wyłącznie budulcem. „Białko” opisuje grupę związków o wielu funkcjach.',
  recall:[{q:'Czym różni się białko proste od złożonego?',a:'Białko proste składa się z aminokwasów, a złożone zawiera dodatkowo część niebiałkową, np. hem w hemoglobinie.'},{q:'Jakie wiązania łączą aminokwasy w łańcuchu białka?',a:'Aminokwasy w łańcuchu białkowym są połączone wiązaniami peptydowymi.'}],
  exam:{q:'Uzasadnij, dlaczego utrata właściwego kształtu enzymu może zaburzyć jego działanie.',a:'Kształt enzymu jest związany z tym, jakie cząsteczki może wiązać. Zmiana jego struktury może utrudnić związanie substratu i przebieg reakcji.'}
 },
 'bio2-5': {
  definitions:[
   ["Denaturacja","Zmiana przestrzennego kształtu białka, która może zakłócić jego działanie."],
   ["Koagulacja","Łączenie drobnych cząstek w większe skupiska, np. podczas ścinania białka jaja."],
   ["Wysalanie","Wytrącanie białka z roztworu przez dodanie dużej ilości odpowiedniej soli; może być odwracalne."],
   ["Próba biuretowa","Badanie wykrywające wiązania peptydowe; wynik dodatni daje fioletowe zabarwienie."],
   ["Próba kontrolna","Punkt odniesienia w doświadczeniu, z którym porównuje się próbę badaną."]],
  hook:'Denaturacja i koagulacja często występują razem, ale opisują coś innego. To częsta pułapka w pytaniach!',
  flow:['czynnik, np. wysoka temperatura','zmiana struktury białka','zmiana właściwości','możliwa utrata funkcji'],
  compare:{title:'Nie myl tych pojęć',headers:['Zjawisko','Co się dzieje?','Przykład / uwaga'],rows:[
   ['Denaturacja','Zostaje naruszona struktura przestrzenna białka.','Może ją wywołać wysoka temperatura; często jest nieodwracalna.'],
   ['Koagulacja','Cząstki koloidu łączą się w większe skupiska.','Może wystąpić np. przy wysalaniu białka.'],
   ['Wysalanie','Sól powoduje wytrącenie białka z roztworu.','Niektóre przypadki można odwrócić, usuwając nadmiar soli.'],
   ['Próba biuretowa','Wykrywa wiązania peptydowe.','Dodatni wynik: fioletowe zabarwienie.']]},
  everyday:{title:'Przykład: gotowane białko jaja',text:'Pod wpływem wysokiej temperatury białka tracą naturalny kształt i mogą tworzyć skupiska. Dlatego płynne białko jaja podczas gotowania ścina się i zmienia wygląd.'},
  trap:'Koagulacja nie zawsze jest odwracalna. Odwracalność wysalania nie oznacza, że ugotowane białko jaja da się przywrócić do pierwotnego stanu.',
  recall:[{q:'Jaki wynik próby biuretowej wskazuje na obecność wiązań peptydowych?',a:'Fioletowe zabarwienie próbki w prawidłowo przeprowadzonej próbie biuretowej.'},{q:'Czym różni się denaturacja od koagulacji?',a:'Denaturacja dotyczy zmiany struktury przestrzennej białka; koagulacja — łączenia cząstek w większe skupiska.'}],
  exam:{q:'Badamy wpływ wysokiej temperatury na białko. Co powinno różnić próbę badawczą i kontrolną?',a:'Badana próbka jest poddana wysokiej temperaturze, a kontrolna nie. Pozostałe warunki powinny być możliwie takie same, aby wynik można było przypisać temperaturze.'}
 },
 'bio2-6': {
  definitions:[
   ["Lipidy","Grupa związków, które zwykle słabo rozpuszczają się w wodzie; należą do nich m.in. tłuszcze."],
   ["Glicerol i kwasy tłuszczowe","Składniki tłuszczu właściwego: jedna cząsteczka glicerolu łączy się z trzema kwasami tłuszczowymi."],
   ["Nasycony i nienasycony","Kwasy nasycone nie mają wiązań podwójnych między atomami węgla, a nienasycone mają co najmniej jedno."],
   ["Hydrofilowy i hydrofobowy","Hydrofilowy oddziałuje z wodą; hydrofobowy unika kontaktu z wodą."],
   ["Fosfolipid","Lipid mający część hydrofilową i hydrofobowe ogony; pomaga tworzyć błony komórkowe."]],
  hook:'Lipidy to nie tylko „tłuszcz w jedzeniu”. Jedne magazynują energię, inne są częścią błon albo pełnią funkcje regulacyjne.',
  flow:['glicerol + kwasy tłuszczowe','tłuszcz właściwy','zapas energii','izolacja i ochrona'],
  compare:{title:'Rodzaje lipidów i ich role',headers:['Rodzaj','Budowa lub cecha','Przykładowa rola'],rows:[
   ['Tłuszcze właściwe','Glicerol połączony z trzema kwasami tłuszczowymi.','Zapas energii, izolacja cieplna i ochrona mechaniczna.'],
   ['Fosfolipidy','Mają część oddziałującą z wodą i części hydrofobowe.','Tworzą dwuwarstwę błon biologicznych.'],
   ['Steroidy','Różnią się budową od tłuszczów właściwych.','Należą do nich cholesterol i niektóre hormony.'],
   ['Woski','Słabo rozpuszczają się w wodzie.','Mogą ograniczać utratę wody z powierzchni organizmu.']]},
  everyday:{title:'Dlaczego olej i woda tworzą warstwy?',text:'Woda jest polarna, a wiele cząsteczek tłuszczu ma charakter niepolarny. Nie mieszają się dobrze, dlatego po odstawieniu mieszaniny warstwy się rozdzielają.'},
  trap:'„Nasycony” i „nienasycony” opisują wiązania między atomami węgla w łańcuchu kwasu tłuszczowego. Nie są synonimami „zwierzęcy” i „roślinny”.',
  recall:[{q:'Co zawiera tłuszcz właściwy?',a:'Glicerol oraz trzy kwasy tłuszczowe połączone z nim wiązaniami estrowymi.'},{q:'Dlaczego fosfolipidy układają się w dwuwarstwę?',a:'Ich części hydrofilowe oddziałują z wodą, a hydrofobowe ogony unikają kontaktu z wodą i kierują się do wnętrza dwuwarstwy.'}],
  exam:{q:'Wyjaśnij, w jaki sposób tkanka tłuszczowa pomaga organizmowi utrzymać temperaturę.',a:'Tkanka tłuszczowa działa jak izolacja: ogranicza tempo utraty ciepła do otoczenia.'}
 },
 'bio2-7': {
  definitions:[
   ["Informacja genetyczna","Zapis instrukcji potrzebnych komórkom do działania i rozwoju organizmu."],
   ["Kwas nukleinowy","Związek zbudowany z nukleotydów; do kwasów nukleinowych należą DNA i RNA."],
   ["Nukleotyd","Jednostka DNA i RNA, złożona z cukru, reszty fosforanowej i zasady azotowej."],
   ["Zasada azotowa","Część nukleotydu oznaczana literą, np. A, T, C, G lub U."],
   ["DNA","Kwas nukleinowy przechowujący informację genetyczną; zwykle ma dwie nici."],
   ["RNA","Kwas nukleinowy, który uczestniczy m.in. w syntezie białek; zwykle ma jedną nić i zawiera uracyl."]],
  hook:'Wyobraź sobie przepis: DNA przechowuje informację, a różne rodzaje RNA pomagają ją odczytać i wykorzystać podczas syntezy białka.',
  flow:['nukleotydy','łańcuch kwasu nukleinowego','informacja w DNA','udział RNA w syntezie białek'],
  compare:{title:'DNA i RNA — porównanie',headers:['Cecha','DNA','RNA'],rows:[
   ['Cukier','Deoksyryboza','Ryboza'],
   ['Zasady','A, T, C, G','A, U, C, G'],
   ['Liczba nici','Zwykle dwie nici tworzące helisę','Zwykle jedna nić'],
   ['Główna rola','Przechowywanie informacji genetycznej','Różne rodzaje uczestniczą m.in. w syntezie białek']]},
  everyday:{title:'Zasada parowania',text:'W dwuniciowym DNA adenina łączy się z tyminą, a cytozyna z guaniną. Jeśli w jednej nici widzisz A–C–G–T, naprzeciwko będą kolejno T–G–C–A.'},
  trap:'Uracyl zastępuje tyminę w RNA, nie w typowym DNA. Nie zapominaj też o słowie „zwykle”: w przyrodzie występują wyjątki od liczby nici.',
  recall:[{q:'Wymień trzy części nukleotydu.',a:'Cukier, reszta fosforanowa oraz zasada azotowa.'},{q:'Którą zasadę znajdziesz w RNA zamiast tyminy?',a:'Uracyl. Pozostałe zasady to adenina, cytozyna i guanina.'}],
  exam:{q:'Jedna nić DNA ma kolejno zasady A–C–G–T. Jakie zasady leżą naprzeciwko?',a:'T–G–C–A: adenina łączy się z tyminą, a cytozyna z guaniną.'}
 }
};
