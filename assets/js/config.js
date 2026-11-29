const SITE_CONFIG = {
  siteName: "Animev1",
  // Cambia a "firebase" si algún día dejas de usar Blogger
  DATA_SOURCE: "blogger",
  bloggerUrl: "https://www.animev1.net",
  disqusShortname: "animev1-net",

  // Firebase principal de usuarios/catálogo (de tu plantilla)
  firebaseMainURL: "https://animeblix-5095d-default-rtdb.firebaseio.com",

  // Firebase de vistas y seguidores (de tu plantilla)
  firebaseViewsConfig: {
    apiKey: "AIzaSyA5_gXUoJ6usF0PsP5rk90DgeFk6fakvok",
    authDomain: "animev1-views.firebaseapp.com",
    databaseURL: "https://animev1-views-default-rtdb.firebaseio.com",
    projectId: "animev1-views",
    storageBucket: "animev1-views.firebasestorage.app",
    appId: "1:401279789589:web:34815807a4c69145e5fc1c"
  },

  labels: {
    genres: ["Action", "School", "Adventure", "Comedy", "Fantasy", "Sport", "Romance", "Shounen", "Drama", "Super Power", "Supranatural"],
    status: ["Completed", "Upcoming", "Ongoing", "Hiatus"],
    types: ["TV", "Movie", "ONA", "OVA", "Donghua", "Special"],
    subbed: ["Sub", "Latino", "Raw"]
  }
};