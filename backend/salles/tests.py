"""Tests API du module salles."""

from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Equipement, ImageSalle, Salle

User = get_user_model()


class BaseSallesAPITestCase(APITestCase):
    """Base de tests avec utilisateurs et salles de référence."""

    def setUp(self):
        self.gestionnaire = User.objects.create_user(
            email="gest1@example.com",
            password="Password123!",
            nom="Gest",
            prenom="Un",
            role="GESTIONNAIRE",
        )
        self.autre_gestionnaire = User.objects.create_user(
            email="gest2@example.com",
            password="Password123!",
            nom="Gest",
            prenom="Deux",
            role="GESTIONNAIRE",
        )
        self.etudiant = User.objects.create_user(
            email="etu@example.com",
            password="Password123!",
            nom="Etu",
            prenom="Un",
            role="ETUDIANT",
        )

        self.equipement_wifi = Equipement.objects.create(
            nom="Wi-Fi", categorie="CONNECTIVITE"
        )
        self.equipement_tv = Equipement.objects.create(
            nom="TV", categorie="AUDIOVISUEL"
        )

        self.salle_active = Salle.objects.create(
            proprietaire=self.gestionnaire,
            nom="Salle Active",
            capacite=10,
            tarif_horaire=Decimal("1500.00"),
            est_active=True,
        )
        self.salle_inactive = Salle.objects.create(
            proprietaire=self.gestionnaire,
            nom="Salle Inactive",
            capacite=6,
            tarif_horaire=Decimal("1000.00"),
            est_active=False,
        )
        self.salle_autre_gestionnaire = Salle.objects.create(
            proprietaire=self.autre_gestionnaire,
            nom="Salle Autre",
            capacite=8,
            tarif_horaire=Decimal("1200.00"),
            est_active=True,
        )
        self.salle_inactive_autre = Salle.objects.create(
            proprietaire=self.autre_gestionnaire,
            nom="Salle Inactive Autre",
            capacite=4,
            tarif_horaire=Decimal("900.00"),
            est_active=False,
        )

    def salle_payload(self, **overrides):
        payload = {
            "nom": "Nouvelle salle",
            "capacite": 12,
            "tarif_horaire": "2000.00",
            "description": "Salle test",
            "fermee_jours_feries": True,
            "est_active": True,
            "type_salle": "SALLE_REUNION",
            "surface_m2": 25,
            "etage": "2e",
            "adresse": "1 rue Didouche Mourad",
            "ville": "Alger",
            "wilaya": "Alger",
            "latitude": "36.752500",
            "longitude": "3.041970",
            "heure_ouverture": "08:00:00",
            "heure_fermeture": "20:00:00",
            "equipement_ids": [str(self.equipement_wifi.id)],
        }
        payload.update(overrides)
        return payload


class SalleReadApiTests(BaseSallesAPITestCase):
    def test_liste_publique_exclut_les_salles_inactives(self):
        response = self.client.get("/api/salles/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        ids = {item["id"] for item in response.data}
        self.assertIn(str(self.salle_active.id), ids)
        self.assertIn(str(self.salle_autre_gestionnaire.id), ids)
        self.assertNotIn(str(self.salle_inactive.id), ids)
        self.assertNotIn(str(self.salle_inactive_autre.id), ids)

    def test_gestionnaire_voit_ses_inactives_mais_pas_celles_d_autrui(self):
        self.client.force_authenticate(user=self.gestionnaire)

        list_response = self.client.get("/api/salles/")
        ids = {item["id"] for item in list_response.data}

        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        self.assertIn(str(self.salle_inactive.id), ids)
        self.assertNotIn(str(self.salle_inactive_autre.id), ids)

        detail_response = self.client.get(
            f"/api/salles/{self.salle_inactive_autre.id}/"
        )
        self.assertEqual(detail_response.status_code, status.HTTP_404_NOT_FOUND)


class MesSallesApiTests(BaseSallesAPITestCase):
    def test_mes_salles_requiert_authentification(self):
        response = self.client.get("/api/salles/mes-salles/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_mes_salles_refuse_etudiant(self):
        self.client.force_authenticate(user=self.etudiant)
        response = self.client.get("/api/salles/mes-salles/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_mes_salles_retourne_uniquement_les_salles_du_gestionnaire(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.get("/api/salles/mes-salles/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        ids = {item["id"] for item in response.data}
        self.assertEqual(
            ids,
            {str(self.salle_active.id), str(self.salle_inactive.id)},
        )


class SalleCreateApiTests(BaseSallesAPITestCase):
    def test_create_salle_requiert_authentification(self):
        response = self.client.post("/api/salles/", self.salle_payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_salle_refuse_etudiant(self):
        self.client.force_authenticate(user=self.etudiant)
        response = self.client.post("/api/salles/", self.salle_payload(), format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_salle_force_proprietaire_connecte(self):
        self.client.force_authenticate(user=self.gestionnaire)
        payload = self.salle_payload(
            proprietaire=str(self.autre_gestionnaire.id),
            equipement_ids=[str(self.equipement_wifi.id), str(self.equipement_tv.id)],
        )

        response = self.client.post("/api/salles/", payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(str(response.data["proprietaire"]), str(self.gestionnaire.id))
        self.assertEqual(
            {item["id"] for item in response.data["equipements"]},
            {str(self.equipement_wifi.id), str(self.equipement_tv.id)},
        )
        salle = Salle.objects.get(pk=response.data["id"])
        self.assertEqual(salle.proprietaire_id, self.gestionnaire.id)


class SalleUpdateDeleteApiTests(BaseSallesAPITestCase):
    def test_patch_salle_requiert_authentification(self):
        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/",
            {"nom": "Nouveau nom"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_patch_salle_refuse_etudiant(self):
        self.client.force_authenticate(user=self.etudiant)
        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/",
            {"nom": "Nouveau nom"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_patch_salle_refuse_autre_gestionnaire(self):
        self.client.force_authenticate(user=self.autre_gestionnaire)
        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/",
            {"nom": "Nouveau nom"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_patch_salle_par_proprietaire(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/",
            {"nom": "Nom mis a jour"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.salle_active.refresh_from_db()
        self.assertEqual(self.salle_active.nom, "Nom mis a jour")

    def test_delete_salle_requiert_authentification(self):
        response = self.client.delete(f"/api/salles/{self.salle_active.id}/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_delete_salle_refuse_etudiant(self):
        self.client.force_authenticate(user=self.etudiant)
        response = self.client.delete(f"/api/salles/{self.salle_active.id}/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_salle_refuse_autre_gestionnaire(self):
        self.client.force_authenticate(user=self.autre_gestionnaire)
        response = self.client.delete(f"/api/salles/{self.salle_active.id}/")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_salle_par_proprietaire(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.delete(f"/api/salles/{self.salle_active.id}/")

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Salle.objects.filter(pk=self.salle_active.id).exists())


class SalleValidationApiTests(BaseSallesAPITestCase):
    def test_post_refuse_heure_fermeture_avant_ou_egale_ouverture(self):
        self.client.force_authenticate(user=self.gestionnaire)
        payload = self.salle_payload(
            heure_ouverture="18:00:00",
            heure_fermeture="18:00:00",
        )

        response = self.client.post("/api/salles/", payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("heure_fermeture", response.data)

    def test_post_refuse_heure_ouverture_tardive_sans_heure_fermeture(self):
        self.client.force_authenticate(user=self.gestionnaire)
        payload = self.salle_payload(heure_ouverture="21:00:00")
        payload.pop("heure_fermeture")

        response = self.client.post("/api/salles/", payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("heure_fermeture", response.data)

    def test_patch_refuse_une_seule_heure_invalide(self):
        self.client.force_authenticate(user=self.gestionnaire)
        self.salle_active.heure_ouverture = "10:00:00"
        self.salle_active.heure_fermeture = "18:00:00"
        self.salle_active.save(update_fields=["heure_ouverture", "heure_fermeture"])

        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/",
            {"heure_ouverture": "19:00:00"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("heure_fermeture", response.data)

    def test_post_refuse_latitude_sans_longitude(self):
        self.client.force_authenticate(user=self.gestionnaire)
        payload = self.salle_payload()
        payload.pop("longitude")

        response = self.client.post("/api/salles/", payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("non_field_errors", response.data)

    def test_patch_refuse_longitude_seule_sur_salle_sans_latitude(self):
        self.client.force_authenticate(user=self.gestionnaire)
        self.salle_active.latitude = None
        self.salle_active.longitude = None
        self.salle_active.save(update_fields=["latitude", "longitude"])

        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/",
            {"longitude": "3.041970"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("non_field_errors", response.data)


class EquipementApiTests(BaseSallesAPITestCase):
    def test_get_equipements_public(self):
        response = self.client.get("/api/equipements/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        noms = {item["nom"] for item in response.data}
        self.assertIn("Wi-Fi", noms)
        self.assertIn("TV", noms)

    def test_post_equipements_non_autorise(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.post(
            "/api/equipements/",
            {"nom": "Projecteur", "categorie": "AUDIOVISUEL"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)


class ImageSalleApiTests(BaseSallesAPITestCase):
    def setUp(self):
        super().setUp()
        self.image_principale = ImageSalle.objects.create(
            salle=self.salle_active,
            url="https://example.com/salle-active-1.jpg",
            legende="Principale",
            est_principale=True,
            ordre=0,
        )
        self.image_secondaire = ImageSalle.objects.create(
            salle=self.salle_active,
            url="https://example.com/salle-active-2.jpg",
            legende="Secondaire",
            est_principale=False,
            ordre=1,
        )
        self.image_autre = ImageSalle.objects.create(
            salle=self.salle_autre_gestionnaire,
            url="https://example.com/autre.jpg",
            legende="Autre",
            est_principale=True,
            ordre=0,
        )

    def test_get_images_publiques_salle_active(self):
        response = self.client.get(f"/api/salles/{self.salle_active.id}/images/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

    def test_get_images_salle_inactive_autre_gestionnaire_introuvable(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.get(
            f"/api/salles/{self.salle_inactive_autre.id}/images/"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_post_image_requiert_authentification(self):
        response = self.client.post(
            f"/api/salles/{self.salle_active.id}/images/",
            {"url": "https://example.com/new.jpg", "legende": "New"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_post_image_refuse_etudiant(self):
        self.client.force_authenticate(user=self.etudiant)
        response = self.client.post(
            f"/api/salles/{self.salle_active.id}/images/",
            {"url": "https://example.com/new.jpg", "legende": "New"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_post_image_refuse_autre_gestionnaire_meme_payload_invalide(self):
        self.client.force_authenticate(user=self.autre_gestionnaire)
        response = self.client.post(
            f"/api/salles/{self.salle_active.id}/images/",
            {"url": "pas-une-url"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_post_image_par_proprietaire(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.post(
            f"/api/salles/{self.salle_active.id}/images/",
            {
                "url": "https://example.com/new.jpg",
                "legende": "Nouvelle",
                "est_principale": False,
                "ordre": 2,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            ImageSalle.objects.filter(
                salle=self.salle_active, url="https://example.com/new.jpg"
            ).exists()
        )

    def test_post_refuse_deuxieme_image_principale(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.post(
            f"/api/salles/{self.salle_active.id}/images/",
            {
                "url": "https://example.com/conflict.jpg",
                "est_principale": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("est_principale", response.data)

    def test_patch_refuse_deuxieme_image_principale(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/images/{self.image_secondaire.id}/",
            {"est_principale": True},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("est_principale", response.data)

    def test_patch_image_principale_existante_autorise_modification_legende(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.patch(
            f"/api/salles/{self.salle_active.id}/images/{self.image_principale.id}/",
            {"legende": "Principale modifiee", "est_principale": True},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.image_principale.refresh_from_db()
        self.assertEqual(self.image_principale.legende, "Principale modifiee")
        self.assertTrue(self.image_principale.est_principale)

    def test_delete_image_refuse_autre_gestionnaire(self):
        self.client.force_authenticate(user=self.autre_gestionnaire)
        response = self.client.delete(
            f"/api/salles/{self.salle_active.id}/images/{self.image_principale.id}/"
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_image_par_proprietaire(self):
        self.client.force_authenticate(user=self.gestionnaire)
        response = self.client.delete(
            f"/api/salles/{self.salle_active.id}/images/{self.image_principale.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(
            ImageSalle.objects.filter(pk=self.image_principale.id).exists()
        )


class SalleConsultationApiTests(BaseSallesAPITestCase):
    """Consultation publique d'une salle active et confidentialité du propriétaire."""

    def test_detail_public_contient_equipements_et_images_sans_email(self):
        self.salle_active.equipements.add(self.equipement_wifi, self.equipement_tv)
        ImageSalle.objects.create(
            salle=self.salle_active,
            url="https://example.com/active.jpg",
            legende="Vue principale",
            est_principale=True,
        )

        response = self.client.get(f"/api/salles/{self.salle_active.id}/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("equipements", response.data)
        self.assertIn("images", response.data)
        self.assertEqual(len(response.data["equipements"]), 2)
        self.assertEqual(len(response.data["images"]), 1)
        self.assertEqual(str(response.data["proprietaire"]), str(self.gestionnaire.id))
        self.assertNotIn(self.gestionnaire.email, str(response.data))

    def test_detail_inactive_404_pour_anonyme_etudiant_et_autre_gestionnaire(self):
        url = f"/api/salles/{self.salle_inactive.id}/"
        self.assertEqual(self.client.get(url).status_code, status.HTTP_404_NOT_FOUND)

        for user in (self.etudiant, self.autre_gestionnaire):
            with self.subTest(user=user.email):
                self.client.force_authenticate(user=user)
                response = self.client.get(url)
                self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
                self.client.force_authenticate(user=None)


class SalleAntiNPlusOneApiTests(APITestCase):
    """La liste des salles reste à nombre de requêtes SQL constant."""

    def setUp(self):
        self.gestionnaire = User.objects.create_user(
            email="perf@example.com",
            password="Password123!",
            nom="Perf",
            prenom="Test",
            role="GESTIONNAIRE",
        )
        self.equipements = [
            Equipement.objects.create(nom=f"Équipement {i}", categorie="CONFORT")
            for i in range(2)
        ]

    def _creer_salles(self, count, debut=0):
        for index in range(debut, debut + count):
            salle = Salle.objects.create(
                proprietaire=self.gestionnaire,
                nom=f"Salle {index}",
                capacite=4 + index,
                tarif_horaire=Decimal("1000.00"),
                est_active=True,
            )
            salle.equipements.add(*self.equipements)
            for image_index in range(2):
                ImageSalle.objects.create(
                    salle=salle,
                    url=f"https://example.com/salle-{index}-{image_index}.jpg",
                    legende=f"Vue {image_index}",
                    est_principale=image_index == 0,
                    ordre=image_index,
                )

    def _compter_requetes_liste(self):
        with CaptureQueriesContext(connection) as queries:
            response = self.client.get("/api/salles/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return len(queries), len(response.data)

    def test_liste_reste_a_requetes_constantes_quand_le_catalogue_grandit(self):
        self._creer_salles(2)
        requetes_deux, total_deux = self._compter_requetes_liste()
        self.assertEqual(total_deux, 2)

        self._creer_salles(3, debut=2)
        requetes_cinq, total_cinq = self._compter_requetes_liste()
        self.assertEqual(total_cinq, 5)

        self.assertEqual(requetes_deux, requetes_cinq)
        self.assertLessEqual(requetes_cinq, 5)


class ImageSalleUploadApiTests(BaseSallesAPITestCase):
    """Upload multipart des photos de salle vers Cloudinary (appels mockés)."""

    PNG_HEADER = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    JPEG_HEADER = b"\xff\xd8\xff\xe0" + b"\x00" * 32
    CLOUDINARY_SETTINGS = {
        "CLOUDINARY_CLOUD_NAME": "demo-cloud",
        "CLOUDINARY_API_KEY": "cle-demo",
        "CLOUDINARY_API_SECRET": "secret-demo",
    }
    URL_CLOUDINARY = (
        "https://res.cloudinary.com/demo-cloud/image/upload/dz-cowork/salles/photo.png"
    )

    def _fichier(self, nom="photo.png", contenu=None, content_type="image/png"):
        return SimpleUploadedFile(
            nom,
            contenu if contenu is not None else self.PNG_HEADER,
            content_type=content_type,
        )

    def _url_upload(self, salle=None):
        return f"/api/salles/{(salle or self.salle_active).id}/images/upload/"

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_valide_enregistre_secure_url_dans_dossier_dedie(self, mock_upload):
        mock_upload.return_value = {"secure_url": self.URL_CLOUDINARY}
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.post(
            self._url_upload(),
            {"image": self._fichier(), "legende": "Vue principale"},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["url"], self.URL_CLOUDINARY)
        self.assertEqual(response.data["legende"], "Vue principale")
        self.assertFalse(response.data["est_principale"])
        self.assertTrue(
            ImageSalle.objects.filter(
                salle=self.salle_active,
                url=self.URL_CLOUDINARY,
                legende="Vue principale",
            ).exists()
        )
        mock_upload.assert_called_once()
        args, kwargs = mock_upload.call_args
        self.assertEqual(kwargs["folder"], "dz-cowork/salles")
        self.assertEqual(kwargs["resource_type"], "image")
        self.assertIs(args[0], response.wsgi_request.FILES["image"])

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_requiert_proprietaire(self, mock_upload):
        self.client.force_authenticate(user=self.autre_gestionnaire)

        response = self.client.post(
            self._url_upload(), {"image": self._fichier()}, format="multipart"
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        mock_upload.assert_not_called()

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_requiert_authentification(self, mock_upload):
        response = self.client.post(
            self._url_upload(), {"image": self._fichier()}, format="multipart"
        )

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        mock_upload.assert_not_called()

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_refuse_type_mime_non_autorise(self, mock_upload):
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.post(
            self._url_upload(),
            {"image": self._fichier("image.gif", content_type="image/gif")},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("image", response.data)
        mock_upload.assert_not_called()

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_refuse_extension_non_autorisee(self, mock_upload):
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.post(
            self._url_upload(),
            {"image": self._fichier("photo.txt")},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("image", response.data)
        mock_upload.assert_not_called()

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_refuse_signature_binaire_incoherente(self, mock_upload):
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.post(
            self._url_upload(),
            {"image": self._fichier("photo.png", contenu=b"ceci n'est pas une image")},
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("image", response.data)
        mock_upload.assert_not_called()

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_refuse_fichier_trop_volumineux(self, mock_upload):
        self.client.force_authenticate(user=self.gestionnaire)
        gros_fichier = self._fichier(
            "gros.png", contenu=self.PNG_HEADER + b"\x00" * (5 * 1024 * 1024)
        )

        response = self.client.post(
            self._url_upload(), {"image": gros_fichier}, format="multipart"
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("5 Mo", str(response.data["image"]))
        mock_upload.assert_not_called()

    @override_settings(
        CLOUDINARY_CLOUD_NAME="", CLOUDINARY_API_KEY="", CLOUDINARY_API_SECRET=""
    )
    @patch("cloudinary.uploader.upload")
    def test_upload_config_cloudinary_manquante_renvoie_503(self, mock_upload):
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.post(
            self._url_upload(), {"image": self._fichier()}, format="multipart"
        )

        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertIn("Cloudinary", response.data["detail"])
        mock_upload.assert_not_called()

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload", side_effect=RuntimeError("reseau"))
    def test_upload_echec_cloudinary_renvoie_503(self, mock_upload):
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.post(
            self._url_upload(), {"image": self._fichier()}, format="multipart"
        )

        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertIn("Cloudinary", response.data["detail"])
        mock_upload.assert_called_once()

    @override_settings(**CLOUDINARY_SETTINGS)
    @patch("cloudinary.uploader.upload")
    def test_upload_comme_principale_desactive_ancienne_image(self, mock_upload):
        mock_upload.return_value = {"secure_url": self.URL_CLOUDINARY}
        ancienne = ImageSalle.objects.create(
            salle=self.salle_active,
            url="https://example.com/ancienne.jpg",
            est_principale=True,
        )
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.post(
            self._url_upload(),
            {
                "image": self._fichier("photo.jpg", self.JPEG_HEADER, "image/jpeg"),
                "est_principale": "true",
            },
            format="multipart",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["est_principale"])
        ancienne.refresh_from_db()
        self.assertFalse(ancienne.est_principale)
        self.assertEqual(
            ImageSalle.objects.filter(
                salle=self.salle_active, est_principale=True
            ).count(),
            1,
        )

    def test_suppression_image_non_cloudinary_en_base(self):
        image_locale = ImageSalle.objects.create(
            salle=self.salle_active,
            url="https://example.com/legacy.jpg",
        )
        self.client.force_authenticate(user=self.gestionnaire)

        response = self.client.delete(
            f"/api/salles/{self.salle_active.id}/images/{image_locale.id}/"
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(ImageSalle.objects.filter(pk=image_locale.id).exists())
