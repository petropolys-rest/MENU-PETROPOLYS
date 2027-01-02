"use strict";

// ---------------------------------------------------------------------------
// La carta del pedido en línea: categorías, platillos, precios y opciones.
// La usan las dos versiones (pedido-celular.js y pedido-compu.js): para cambiar
// un precio o un platillo se cambia solo aquí. Transcrita de assets/menu-*.
// ---------------------------------------------------------------------------
window.CARTA = (() => {
  const FILLINGS = ["Carne asada", "Cochinita", "Pollo", "Relleno negro", "Milanesa", "Pierna"];
  const AGUAS = ["Horchata", "Jamaica", "Tamarindo", "Cebada", "Té", "Piña con chaya", "Fresa-kiwi", "Limón con chía", "Pepino"];
  const opt = (name, values) => ({
    name,
    values: values.map((v) => (Array.isArray(v) ? { label: v[0], add: v[1] } : { label: v, add: 0 })),
  });
  const FRUTA = opt("Fruta", [["Sin fruta", 0], ["Con fruta", 15]]);
  const AGUA = opt("Sabor del agua", AGUAS);
  const ESTILO_HAMBURGUESA = opt("Estilo", [["Clásica", 0], ["BBQ", 15], ["Hawaiana", 15]]);

  const MENU = [
    {
      id: "desayunos",
      label: "Desayunos",
      note: "Todos los desayunos incluyen café y postre.",
      notaTarjetas: "Todos los paquetes de desayuno incluyen café y postre. Agrega fruta por $15.", // en computadora
      sections: [
        {
          items: [
            { id: "d-combinado", name: "Combinado yucateco", price: 160, options: [FRUTA] },
            { id: "d-chilaquiles", name: "Chilaquiles", price: 150, options: [opt("Con", ["Carne asada", "Pollo", "Huevo estrellado"]), FRUTA] },
            { id: "d-motulenos", name: "Huevos motuleños", price: 150, options: [FRUTA] },
            { id: "d-club", name: "Club sandwich", price: 150, options: [FRUTA] },
            { id: "d-estrellados", name: "Huevos estrellados con tocino y hot cakes", price: 170, options: [FRUTA] },
            { id: "d-huevos-gusto", name: "Huevos al gusto", price: 140, options: [opt("Preparación", ["Con jamón", "Con tocino", "Con chorizo", "A la mexicana"]), FRUTA] },
            { id: "d-burro", name: "Burro", price: 150, options: [opt("Relleno", ["Milanesa", "Asado", "Cochinita", "Pierna"]), FRUTA] },
          ],
        },
      ],
    },
    {
      id: "diarios",
      label: "Platillos diarios",
      sections: [
        {
          items: [
            { id: "p-chilaquiles", name: "Chilaquiles preparados", price: 120, options: [opt("A elegir", ["Huevo", "Asado", "Pollo"])] },
            { id: "p-omelet", name: "Omelet", price: 90, options: [opt("Tipo", ["Jamón y queso", "Tres quesos"])] },
            { id: "p-quesadillas", name: "Quesadillas o burritas", price: 70, options: [opt("Elige", ["Quesadillas", "Burritas"])] },
            { id: "p-quesadillas-prep", name: "Quesadillas o burritas preparadas", price: 85, options: [opt("Elige", ["Quesadillas", "Burritas"])] },
            { id: "p-tostadas", name: "Tostadas de pollo", desc: "3 piezas", price: 85 },
            { id: "p-combinado", name: "Combinado yucateco tradicional", desc: "Un salbute, un panucho y un antojito con 4 guisos típicos", price: 110 },
            { id: "p-club", name: "Club sandwich", desc: "Lechuga, jamón, jitomate, pimientos, quesos, tocino y papas fritas", price: 120 },
            { id: "p-revueltos", name: "Huevos revueltos", price: 85, options: [opt("Preparación", ["A la mexicana", "Con jamón", "Con chorizo"])] },
            { id: "p-ensalada", name: "Ensalada de frutas", desc: "Frutas de temporada con yogurt y granola", price: 80 },
            { id: "p-motulenos", name: "Huevos motuleños", desc: "Huevos estrellados sobre tortillas fritas y frijoles negros, bañados en salsa de tomate, jamón, chícharos, plátano macho y queso", price: 105, tag: "Tradición yucateca" },
          ],
        },
      ],
    },
    {
      id: "fuertes",
      label: "Platos fuertes",
      sections: [
        {
          items: [
            { id: "f-tampiquena", name: "Tampiqueña de arrachera", desc: "Corte de arrachera con frijol, 1 quesadilla, arroz, ensalada y plátanos fritos", price: 190 },
            { id: "f-pechuga-rellena", name: "Pechuga rellena de jamón y queso", desc: "O gratinada, con papas fritas", price: 170, options: [opt("Elige", ["Rellena de jamón y queso", "Gratinada"])] },
            { id: "f-poc-chuc", name: "Poc chuc", desc: "Pierna de cerdo asada estilo Yucatán", price: 150 },
            { id: "f-bistec", name: "Bistec de res a la mexicana", price: 160 },
            { id: "f-cochinita", name: "Cochinita pibil", price: 150 },
            { id: "f-filete", name: "Filete de pescado empanizado", price: 150 },
            { id: "f-pavo", name: "Pavo en relleno negro", price: 150 },
            { id: "f-pollo-frito", name: "Pollo frito con papas", price: 150 },
            { id: "f-fajitas", name: "Fajitas de pollo", price: 150 },
            { id: "f-pechuga-asada", name: "Pechuga asada o gratinada", price: 150, options: [opt("Elige", ["Asada", "Gratinada"])] },
            { id: "f-encebollada", name: "Pechuga encebollada", price: 150 },
            { id: "f-milanesa", name: "Milanesa de pollo", desc: "Con papas", price: 170 },
          ],
        },
        {
          title: "Caldos",
          items: [
            { id: "c-caldo-pollo", name: "Caldo de pollo con verduras", price: 130 },
            { id: "c-consome", name: "Consomé de pollo", price: 75 },
            { id: "c-sopa-lima", name: "Sopa de lima", price: 130 },
          ],
        },
        {
          title: "Especial de domingo",
          items: [{ id: "e-lechon", name: "Lechón al horno", price: 150, tag: "Solo domingo" }],
        },
      ],
    },
    {
      id: "paquetes",
      label: "Paquetes",
      sections: [
        {
          title: "Paquetes de comida",
          note: "Incluyen entrada, plato fuerte, agua fresca y postre.",
          items: [
            { id: "k-filete", name: "Paquete filete de pescado empanizado", price: 160, options: [AGUA] },
            { id: "k-fajitas", name: "Paquete fajitas de pollo a la mexicana", price: 160, options: [AGUA] },
            { id: "k-poc-chuc", name: "Paquete poc chuc", price: 160, options: [AGUA] },
          ],
        },
        {
          title: "Paquetes rápidos",
          items: [
            { id: "k-1", name: "Paquete 1: Hamburguesa gourmet", desc: "Con papas fritas y agua fresca", price: 140, options: [ESTILO_HAMBURGUESA, AGUA] },
            { id: "k-2", name: "Paquete 2: Torta cubana", desc: "Más un panucho o taco y agua fresca", price: 120, options: [opt("Acompaña con", ["Panucho", "Taco"]), AGUA] },
            { id: "k-3", name: "Paquete 3: 3 panuchos, salbutes o tacos", price: 90, options: [opt("Elige", ["Panuchos", "Salbutes", "Tacos"]), opt("Guiso", FILLINGS)] },
          ],
        },
      ],
    },
    {
      id: "antojitos",
      label: "Antojitos y tortas",
      note: "De carne asada, cochinita, pollo, relleno negro, milanesa o pierna: ¡de lo que quieras!",
      sections: [
        {
          items: [
            { id: "a-pieza", name: "Panucho, salbute o taco de maíz", desc: "Precio por pieza", price: 30, options: [opt("Elige", ["Panucho", "Salbute", "Taco de maíz"]), opt("Guiso", FILLINGS)] },
            { id: "a-3-piezas", name: "3 piezas a elegir", desc: "Panuchos, salbutes o tacos", price: 90, options: [opt("Elige", ["Panuchos", "Salbutes", "Tacos"]), opt("Guiso", FILLINGS)] },
            { id: "a-taco-harina", name: "Taco de tortilla de harina", price: 35, options: [opt("Guiso", FILLINGS)] },
            { id: "a-tacos-petropolys", name: "Tacos Petropolys", desc: "Tortilla de harina, pierna y queso", price: 40 },
          ],
        },
        {
          title: "Tortas",
          items: [
            { id: "t-carne", name: "Torta de carne", price: 50, options: [opt("Carne", ["Cochinita", "Relleno", "Pierna", "Pollo deshebrado"])] },
            { id: "t-especial", name: "Torta especial", desc: "Una carne más jamón y queso o un huevo estrellado", price: 60, options: [opt("Carne", ["Asado", "Milanesa"]), opt("Con", ["Jamón y queso", "Huevo estrellado"])] },
            { id: "t-petropolys", name: "Torta Petropolys", desc: "Pavo, pierna y queso. ¡Tienes que probarla!", price: 70, tag: "De la casa" },
            { id: "t-cubana", name: "Torta cubana", desc: "Carne más jamón, queso y huevo estrellado", price: 70 },
            { id: "t-super-fa", name: "Torta Super FA", desc: "Tu elección de tres carnes (escríbelas en la nota)", price: 70 },
          ],
        },
        {
          title: "Hamburguesas",
          items: [
            { id: "h-hamburguesa", name: "Hamburguesa de arrachera o sirloin", desc: "150 g de carne asada con queso, lechuga, guarnición y papas fritas", price: 95, options: [opt("Carne", ["Arrachera", "Sirloin"]), ESTILO_HAMBURGUESA] },
          ],
        },
      ],
    },
    {
      id: "postres",
      label: "Postres y extras",
      sections: [
        {
          items: [
            { id: "x-postre", name: "Postre", desc: "Sujeto a disponibilidad", price: 50, options: [opt("Elige", ["Flan", "Pay de queso", "Gelatina de sabores", "Pastel de tres leches"])] },
            { id: "x-papas", name: "Papas fritas", price: 75 },
            { id: "x-platanos", name: "Plátanos fritos", price: 60 },
          ],
        },
      ],
    },
    {
      id: "bebidas",
      label: "Bebidas",
      sections: [
        {
          items: [
            { id: "b-olla", name: "Café de olla con crema", price: 45 },
            { id: "b-cafe", name: "Café americano o con leche", price: 40, options: [opt("Elige", ["Americano", "Con leche"])] },
            { id: "b-capuchino", name: "Capuchino", price: 45 },
            { id: "b-chocolate", name: "Chocolate caliente", price: 50 },
            { id: "b-naranja", name: "Jugo de naranja", desc: "500 ml", price: 35 },
            { id: "b-agua-500", name: "Agua fresca", desc: "500 ml", price: 30, options: [AGUA] },
            { id: "b-agua-litro", name: "Agua fresca de litro", price: 40, options: [AGUA] },
            { id: "b-jarra", name: "Jarra de agua fresca", price: 90, options: [AGUA] },
          ],
        },
      ],
    },
  ];

  const ITEMS = new Map();
  MENU.forEach((cat) =>
    cat.sections.forEach((section) =>
      section.items.forEach((item) => ITEMS.set(item.id, { ...item, category: cat.label })),
    ),
  );

  return { MENU, ITEMS, FRUTA };
})();
