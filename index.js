const express = require("express");

const app = express();
app.use(express.json());

const COOKIE_PAICOR = process.env.COOKIE_PAICOR;

const headers = {
  accept: "application/json, text/javascript, */*; q=0.01",
  "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
  "x-requested-with": "XMLHttpRequest",
  cookie: COOKIE_PAICOR,
};

async function postPaicor(endpoint, id) {
  const res = await fetch(
    `https://paicorvirtual.cba.gov.ar/Establishment/${endpoint}`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ IdEstablishment: id }),
    }
  );

  return await res.json();
}

function unique(list) {
  return [...new Set(list.filter(Boolean))];
}

app.get("/", (req, res) => {
  res.json({
    ok: true,
    message: "API PAICOR funcionando",
    ejemplo: "/colegio/EE0520100",
  });
});

app.get("/colegio/:id", async (req, res) => {
  try {
    const id = req.params.id;

    if (!COOKIE_PAICOR) {
      return res.status(500).json({
        error: true,
        message: "Falta configurar COOKIE_PAICOR",
      });
    }

    const [dataColegio, dataLevels, dataServices, dataFeatures] =
      await Promise.all([
        postPaicor("GetEstablishment", id),
        postPaicor("GetLevelsEstablishment", id),
        postPaicor("GetServicesEstablishment", id),
        postPaicor("GetFeaturesEstablishment", id),
      ]);

    const colegio = dataColegio.establishment?.[0] || {};
    const levels = dataLevels.Levels || [];
    const services = dataServices.Services || [];
    const features = dataFeatures.Features || [];

    const servicesByLevel = {};
    services.forEach((s) => {
      if (!servicesByLevel[s.Level]) servicesByLevel[s.Level] = [];
      servicesByLevel[s.Level] = unique([...servicesByLevel[s.Level], s.Service]);
    });

    const turnsByLevel = {};
    features.forEach((f) => {
      if (!turnsByLevel[f.Level]) turnsByLevel[f.Level] = [];
      turnsByLevel[f.Level] = unique([...turnsByLevel[f.Level], f.Turn]);
    });

    const resultado = {
      ...colegio,

      Levels: levels,
      LevelNames: unique(levels.map((l) => l.Level)).join(", "),
      PaicorCodes: unique(levels.map((l) => l.IdInstitution)).join(", "),

      Services: services,
      ServiceNames: unique(services.map((s) => s.Service)).join(", "),
      ServicesByLevel: servicesByLevel,

      Features: features,
      TurnNames: unique(features.map((f) => f.Turn)).join(", "),
      TurnsByLevel: turnsByLevel,
      TypeEducationNames: unique(features.map((f) => f.TypeEducation)).join(", "),
    };

    res.json(resultado);
  } catch (error) {
    res.status(500).json({
      error: true,
      message: error.message,
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`API corriendo en puerto ${PORT}`);
});