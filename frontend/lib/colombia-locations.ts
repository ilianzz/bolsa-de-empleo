export interface ColombiaLocation {
  city: string;
  state: string;
  country: string;
  countryCode: string;
  displayLabel: string;
  displaySublabel: string;
}

const DEPARTMENTS: { name: string; cities: string[] }[] = [
  { name: "Amazonas", cities: ["Leticia", "Puerto Nariño"] },
  { name: "Antioquia", cities: ["Medellín", "Bello", "Itagüí", "Envigado", "Rionegro", "Apartadó", "Turbo", "Caucasia", "Carepa", "Chigorodó", "La Estrella", "Sabaneta", "Caldas", "Copacabana", "Girardota", "Barbosa", "San Pedro de los Milagros", "Marinilla", "El Carmen de Viboral", "La Ceja", "Jardín", "Andes", "Támesis", "Jericó", "Santa Fe de Antioquia", "Yarumal", "Amagá", "Angostura", "Belmira", "Carolina del Príncipe", "Donmatías", "Entrerríos", "Gómez Plata", "Guadalupe", "Guarne", "Heliconia", "Liborina", "Montebello", "Peque", "Salgar", "San Jerónimo", "San Rafael", "San Roque", "Santo Domingo", "Santuario", "Segovia", "Sopetrán", "Titiribí", "Urrao", "Venecia", "Yalí", "Yolombó", "Yondó", "Zaragoza"] },
  { name: "Arauca", cities: ["Arauca", "Saravena", "Tame", "Arauquita", "Cravo Norte", "Fortul", "Puerto Rondón"] },
  { name: "Atlántico", cities: ["Barranquilla", "Soledad", "Malambo", "Puerto Colombia", "Sabanagrande", "Sabanalarga", "Baranoa", "Campo de la Cruz", "Galapa", "Juan de Acosta", "Luruaco", "Manatí", "Palmar de Varela", "Piojó", "Polonuevo", "Ponedera", "Repelón", "Santa Lucía", "Santo Tomás", "Suán", "Tubará", "Usiacurí"] },
  { name: "Bolívar", cities: ["Cartagena", "Magangué", "El Carmen de Bolívar", "Turbaco", "Arjona", "Mompós", "San Pablo", "Santa Rosa", "María la Baja", "Calamar", "Achí", "Altos del Rosario", "Arenal", "Cicuco", "Córdoba", "El Guamo", "Hatillo de Loba", "Mahates", "Margarita", "Montecristo", "Morales", "Pinillos", "Regidor", "Río Viejo", "San Cristóbal", "San Estanislao", "San Fernando", "San Jacinto", "San Juan Nepomuceno", "San Martín de Loba", "Santa Catalina", "Santa Rosa de Lima", "Soplaviento", "Talaigua Nuevo", "Tiquisio", "Turbaná", "Villanueva", "Zambrano"] },
  { name: "Boyacá", cities: ["Tunja", "Duitama", "Sogamoso", "Paipa", "Chiquinquirá", "Samacá", "Sutanarchán", "Ramiriquí", "Ráquira", "Nobsa", "Socotá", "Soatá", "Miraflores", "La Uvita", "Guatavita", "Tibasosa", "Firavitoba", "Iza", "Cómbita", "Oicatá", "Chivatá", "Motavita", "Tuta", "Siachoque", "Tota", "Pesca", "Cuítiva", "Aquitania", "Villa de Leyva", "Santa Sofía", "Sutamarchán", "Saboyá", "San Miguel de Sema", "Caldas", "La Capilla", "San Pablo de Borbur", "Muzo", "Otanche", "Puerto Boyacá", "Cubará", "Guacamayas", "Panqueba", "San Mateo", "Guayatá", "Sutatenza", "Tenza", "Turmequé", "Úmbita", "Viracachá"] },
  { name: "Caldas", cities: ["Manizales", "Villamaría", "Chinchiná", "Pereira", "La Dorada", "Riosucio", "Anserma", "Salamina", "Aranzazu", "Belalcázar", "Filadelfia", "La Merced", "Manzanares", "Marmato", "Marulanda", "Neira", "Norcasia", "Pácora", "Palestina", "Pensilvania", "Risaralda", "San José", "Supía", "Victoria", "Viterbo"] },
  { name: "Caquetá", cities: ["Florencia", "San Vicente del Caguán", "Cartagena del Chairá", "Puerto Rico", "La Montañita", "El Doncello", "El Paujíl", "Albania", "Curillo", "San José del Fragua", "Valparaíso", "Solita", "Solano", "Milan"] },
  { name: "Casanare", cities: ["Yopal", "Aguazul", "Villanueva", "Paz de Ariporo", "Támara", "Trinidad", "Monterrey", "Hato Corozal", "La Salina", "Maní", "Nunchía", "Orocué", "Pore", "Recetor", "Sabanalarga", "Sácama", "San Luis de Gaceno"] },
  { name: "Cauca", cities: ["Popayán", "Santander de Quilichao", "Puerto Tejada", "Patía", "El Tambo", "Miranda", "Corinto", "Caloto", "Toribío", "Silvia", "Piendamó", "Cajibío", "Timbío", "Rosas", "La Sierra", "Almaguer", "Argelia", "Balboa", "Buenos Aires", "Florencia", "Guachené", "Inzá", "Jambaló", "La Vega", "López", "Mercaderes", "Páez", "Puracé", "San Sebastián", "Santa Rosa", "Sucre", "Timbiquí", "Totoró", "Villa Rica"] },
  { name: "Cesar", cities: ["Valledupar", "Aguachica", "Codazzi", "La Paz", "San Diego", "Bosconia", "El Copey", "Chimichagua", "Curumaní", "Astrea", "Becerril", "Chiriguaná", "El Paso", "Gamarra", "La Gloria", "La Jagua de Ibirico", "Pailitas", "Pelaya", "Río de Oro", "San Alberto", "San Martín", "Tamalameque"] },
  { name: "Chocó", cities: ["Quibdó", "Istmina", "Tadó", "Condoto", "Nóvita", "Bagadó", "Bahía Solano", "Bajo Baudó", "Bojayá", "Cértegui", "El Cantón de San Pablo", "El Carmen de Atrato", "Juradó", "Litoral del San Juan", "Medio Atrato", "Medio Baudó", "Medio San Juan", "Nugüí", "Nuquí", "Río Iró", "Río Quito", "San José del Palmar", "Sipí", "Unguía"] },
  { name: "Córdoba", cities: ["Montería", "Lorica", "Cereté", "Sahagún", "Tierralta", "Ciénaga de Oro", "San Pelayo", "Planeta Rica", "Montelíbano", "Puerto Libertador", "San Antero", "San Bernardo del Viento", "San Carlos", "Cotorra", "Chimá", "Chinú", "La Apartada", "Los Córdobas", "Momil", "Moñitos", "Purísima", "Santa Cruz de Lorica", "Tuchín", "Valencia"] },
  { name: "Cundinamarca", cities: ["Bogotá", "Soacha", "Facatativá", "Zipaquirá", "Chía", "Cajicá", "Madrid", "Mosquera", "Funza", "Girardot", "Fusagasugá", "Ubaté", "Villeta", "La Mesa", "Sibaté", "Tocancipá", "Gachancipá", "Sopó", "Cota", "Tabio", "Tenjo", "Subachoque", "El Rosal", "Bojacá", "Sibaté", "Silvania", "Pasca", "Arbeláez", "San Bernardo", "Cabrera", "Venecia", "Nilo", "Agua de Dios", "Nariño", "Tocaima", "Apulo", "Viotá", "San Antonio del Tequendama", "Cachipay", "La Peña", "Yacopí", "Caparrapí", "Puerto Salgar", "Guaduas", "Chaguaní", "Útica", "Vianí", "Beltrán", "San Juan de Rioseco", "Quipile", "Anolaima", "Bituima", "El Colegio", "Granada", "Sasaima", "Villagómez", "Albán", "La Vega", "Nimaima", "Nocaima", "San Francisco", "Supatá", "Vergara", "Cáqueza", "Chipaque", "Choachí", "Fómeque", "Fosca", "Guayabetal", "Gutiérrez", "Junín", "La Calera", "Ubaque", "Une", "Machetá", "Manta", "Sesquilé", "Suesca", "Tibirita", "Villapinzón", "Chocontá", "Cucunubá", "Lenguazaque", "Sutatausa", "Tausa", "Carmen de Carupa", "Guachetá", "Simijaca", "Susa"] },
  { name: "Guainía", cities: ["Puerto Inírida", "Barranco Minas", "Cacahual", "La Guadalupe", "Morichal Nuevo", "Pana Pana", "San Felipe"] },
  { name: "Guaviare", cities: ["San José del Guaviare", "Calamar", "El Retorno", "Miraflores"] },
  { name: "Huila", cities: ["Neiva", "Pitalito", "Garzón", "La Plata", "Campoalegre", "Rivera", "Baraya", "Tello", "Aipe", "Villavieja", "Hobo", "Yaguará", "Santa María", "Palermo", "Teruel", "Íquira", "Tesalia", "Paicol", "Agrado", "Altamira", "Elías", "Isnos", "Oporapa", "Saladoblanco", "San Agustín", "Tarqui", "Timaná", "Suaza", "Guadalupe", "Acevedo", "Nátaga", "La Argentina", "La Jagua"] },
  { name: "La Guajira", cities: ["Riohacha", "Maicao", "Uribia", "San Juan del Cesar", "Dibulla", "Fonseca", "Albania", "Barrancas", "Distracción", "El Molino", "Hatonuevo", "La Jagua del Pilar", "Urumita", "Villanueva"] },
  { name: "Magdalena", cities: ["Santa Marta", "Ciénaga", "Fundación", "El Banco", "Plato", "Aracataca", "Algarrobo", "Cerro de San Antonio", "Chivolo", "Concordia", "El Piñón", "El Retén", "Guamal", "Nueva Granada", "Pedraza", "Pijiño del Carmen", "Pivijay", "Puebloviejo", "Remolino", "Sabanas de San Ángel", "Salamina", "San Sebastián de Buenavista", "San Zenón", "Santa Bárbara de Pinto", "Sitionuevo", "Tenerife", "Zapayán", "Zona Bananera"] },
  { name: "Meta", cities: ["Villavicencio", "Acacías", "Granada", "Puerto López", "Restrepo", "San Martín", "Cumaral", "Cabuyaro", "Barranca de Upía", "Castilla La Nueva", "Cubarral", "El Calvario", "El Castillo", "El Dorado", "Fuente de Oro", "Guamal", "La Macarena", "La Uribe", "Lejanías", "Mapiripán", "Mesetas", "Puerto Concordia", "Puerto Gaitán", "Puerto Lleras", "Puerto Rico", "San Carlos de Guaroa", "San Juan de Arama", "San Luis de Cubarral", "Vista Hermosa"] },
  { name: "Nariño", cities: ["Pasto", "Tumaco", "Ipiales", "Túquerres", "La Unión", "Barbacoas", "Samaniego", "Sandoná", "El Charco", "Cumbal", "Guachucal", "Aldana", "Ancuya", "Buesaco", "Chachagüí", "Consaca", "Contadero", "Cuaspud", "Cumbitara", "El Rosario", "El Tambo", "Funes", "Fúnes", "Gualmatán", "Iles", "Imués", "La Cruz", "La Florida", "La Llanada", "Linares", "Los Andes", "Magüí", "Mallama", "Mosquera", "Nariño", "Olaya Herrera", "Ospina", "Policarpa", "Potosí", "Providencia", "Puerres", "Pupiales", "Ricaurte", "Roberto Payán", "Sapuyes", "Taminango", "Tangua", "Yacuanquer", "San Lorenzo", "San Pablo", "Santa Bárbara", "Sotomayor"] },
  { name: "Norte de Santander", cities: ["Cúcuta", "Ocaña", "Pamplona", "Los Patios", "Villa del Rosario", "San José de Cúcuta", "San Cayetano", "Ábrego", "Arboledas", "Bochalema", "Bucarasica", "Cáchira", "Cácota", "Chinácota", "Chitagá", "Convención", "Cucutilla", "Durania", "El Carmen", "El Tarra", "El Zulia", "Gramalote", "Hacarí", "Herrán", "La Esperanza", "La Playa de Belén", "Labateca", "Lourdes", "Mutiscua", "Pamplonita", "Puerto Santander", "Ragonvalia", "Salazar", "San Calixto", "San Vicente del Caguán", "Sardinata", "Silos", "Teorama", "Tibú", "Toledo", "Villa Caro"] },
  { name: "Putumayo", cities: ["Mocoa", "Puerto Asís", "Orito", "Valle del Guamuez", "San Miguel", "Sibundoy", "Colón", "Santiago", "Puerto Leguízamo", "Puerto Caicedo", "Villa Garzón", "Puerto Guzmán", "Puerto Caicedo", "Puerto Alegría"] },
  { name: "Quindío", cities: ["Armenia", "Calarcá", "Montenegro", "Quimbaya", "Circasia", "Salento", "Buenavista", "Córdoba", "Filandia", "Génova", "La Tebaida", "Pijao"] },
  { name: "Risaralda", cities: ["Pereira", "Dosquebradas", "Santa Rosa de Cabal", "La Virginia", "Belén de Umbría", "Apía", "Balboa", "Guática", "La Celia", "Marsella", "Mistrató", "Pueblo Rico", "Quinchía", "Santuario"] },
  { name: "San Andrés y Providencia", cities: ["San Andrés", "Providencia"] },
  { name: "Santander", cities: ["Bucaramanga", "Floridablanca", "Girón", "Piedecuesta", "Barrancabermeja", "San Gil", "Socorro", "Vélez", "Lebrija", "Sabana de Torres", "Puente Nacional", "Barbosa", "Cimitarra", "Landázuri", "Málaga", "Rionegro", "Betulia", "Bolívar", "Chima", "Chipatá", "Contratación", "Coromoro", "Curití", "El Guacamayo", "El Playón", "Enciso", "Galán", "Gambita", "Guadalupe", "Guapotá", "Guavatá", "Güepsa", "Hato", "Jesús María", "Jordán", "La Paz", "Matanza", "Mogotes", "Molagavita", "Ocamonte", "Oiba", "Onzaga", "Palmar", "Palmas del Socorro", "Páramo", "Pinchote", "Puente Nacional", "San Andrés", "San Benito", "San Joaquín", "San José de Miranda", "San Miguel", "Santa Bárbara", "Simacota", "Suaita", "Sucre", "Suratá", "Tona", "Valle de San José", "Vetas", "Villanueva", "Zapatoca"] },
  { name: "Sucre", cities: ["Sincelejo", "Corozal", "Tolú", "Sampués", "San Marcos", "San Onofre", "Ovejas", "Coveñas", "San Benito Abad", "Buenavista", "Chalán", "Colosó", "Ciénaga de Oro", "El Roble", "Galeras", "Guaranda", "La Unión", "Los Palmitos", "Majagual", "Morroa", "Palmito", "Río Viejo", "San Pedro", "Sincelejo", "Sucre", "Tolú Viejo"] },
  { name: "Tolima", cities: ["Ibagué", "Espinal", "Líbano", "Honda", "Mariquita", "Fresno", "Melgar", "Chaparral", "Rovira", "San Antonio", "Alvarado", "Ambalema", "Anzoátegui", "Armero", "Ataco", "Cajamarca", "Casabianca", "Coello", "Coyaima", "Cunday", "Dolores", "Falan", "Flandes", "Guamo", "Herveo", "Icononzo", "Lérida", "Murillo", "Natagaima", "Ortega", "Palocabildo", "Piedras", "Planadas", "Prado", "Purificación", "Rioblanco", "Roncesvalles", "Saldaña", "San Antonio", "San Luis", "Santa Isabel", "Suárez", "Valle de San Juan", "Venadillo", "Villahermosa", "Villarrica"] },
  { name: "Valle del Cauca", cities: ["Cali", "Buenaventura", "Palmira", "Tuluá", "Cartago", "Buga", "Yumbo", "Jamundí", "Roldanillo", "Sevilla", "Candelaria", "Dagua", "La Unión", "Zarzal", "Caicedonia", "El Cerrito", "Florida", "Ginebra", "Guacarí", "La Victoria", "Obando", "Palmira", "Pradera", "Restrepo", "San Pedro", "Tororo", "Trujillo", "Versalles", "Vijes", "Yotoco", "Alcalá", "Andalucía", "Ansermanuevo", "Argelia", "Bolívar", "Buga", "Bugalagrande", "Candelaria", "Cali", "Cartago", "Caicedonia", "El Águila", "El Cairo", "El Dovio", "Florida", "Ginebra", "Guacarí", "Jamundí", "La Cumbre", "La Unión", "La Victoria", "Obando", "Palmira", "Pradera", "Restrepo", "Riofrío", "Roldanillo", "San Pedro", "Sevilla", "Toro", "Trujillo", "Tuluá", "Ulloa", "Versalles", "Vijes", "Yotoco", "Yumbo", "Zarzal"] },
  { name: "Vaupés", cities: ["Mitú", "Carurú", "Pacoa", "Papunaua", "Taraira", "Yavaraté"] },
  { name: "Vichada", cities: ["Puerto Carreño", "La Primavera", "Santa Rosalía", "Cumaribo"] },
];

const MAIN_COUNTRIES = [
  { name: "Colombia", code: "CO", emoji: "🇨🇴" },
  { name: "Estados Unidos", code: "US", emoji: "🇺🇸" },
  { name: "México", code: "MX", emoji: "🇲🇽" },
  { name: "España", code: "ES", emoji: "🇪🇸" },
  { name: "Argentina", code: "AR", emoji: "🇦🇷" },
  { name: "Brasil", code: "BR", emoji: "🇧🇷" },
  { name: "Chile", code: "CL", emoji: "🇨🇱" },
  { name: "Perú", code: "PE", emoji: "🇵🇪" },
  { name: "Ecuador", code: "EC", emoji: "🇪🇨" },
  { name: "Venezuela", code: "VE", emoji: "🇻🇪" },
];

export function getAllColombiaLocations(): ColombiaLocation[] {
  const locations: ColombiaLocation[] = [];

  locations.push({
    city: "",
    state: "",
    country: "Colombia",
    countryCode: "CO",
    displayLabel: "🇨🇴 Colombia",
    displaySublabel: "País",
  });

  for (const dept of DEPARTMENTS) {
    locations.push({
      city: "",
      state: dept.name,
      country: "Colombia",
      countryCode: "CO",
      displayLabel: `📍 ${dept.name}`,
      displaySublabel: "Departamento, Colombia",
    });

    for (const city of dept.cities) {
      locations.push({
        city,
        state: dept.name,
        country: "Colombia",
        countryCode: "CO",
        displayLabel: city,
        displaySublabel: `${dept.name}, Colombia`,
      });
    }
  }

  for (const c of MAIN_COUNTRIES) {
    if (c.code === "CO") continue;
    locations.push({
      city: "",
      state: "",
      country: c.name,
      countryCode: c.code,
      displayLabel: `${c.emoji} ${c.name}`,
      displaySublabel: "País",
    });
  }

  return locations;
}
