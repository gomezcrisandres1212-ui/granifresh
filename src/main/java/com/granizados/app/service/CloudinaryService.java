package com.granizados.app.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@Service
public class CloudinaryService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryService.class);

    private final Cloudinary cloudinary;
    private final boolean configurado;

    public CloudinaryService(
            @Value("${cloudinary.cloud-name:y2fbp57h}") String cloudName,
            @Value("${cloudinary.api-key:}") String apiKey,
            @Value("${cloudinary.api-secret:AeH9qxtNNOiV60qVgTCDmq_LqUo}") String apiSecret) {

        if (apiKey != null && !apiKey.isBlank() && !apiKey.equalsIgnoreCase("PENDIENTE")) {
            this.cloudinary = new Cloudinary(ObjectUtils.asMap(
                    "cloud_name", cloudName,
                    "api_key", apiKey.trim(),
                    "api_secret", apiSecret.trim(),
                    "secure", true
            ));
            this.configurado = true;
            log.info("Cloudinary inicializado correctamente para cloud_name: {}", cloudName);
        } else {
            this.cloudinary = null;
            this.configurado = false;
            log.warn("Cloudinary pendiente de api-key. Sube tus credenciales completas para activar subida.");
        }
    }

    public boolean isConfigurado() {
        return configurado;
    }

    public String subirImagen(MultipartFile file, String carpeta) throws IOException {
        if (!configurado || cloudinary == null) {
            throw new IllegalStateException("Cloudinary no está configurado aún. Falta ingresar el API Key numérico.");
        }
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("El archivo seleccionado está vacío.");
        }

        String folderDestino = (carpeta != null && !carpeta.isBlank())
                ? "granifresh/" + carpeta.trim()
                : "granifresh/general";

        Map<?, ?> params = ObjectUtils.asMap(
                "folder", folderDestino,
                "resource_type", "image"
        );

        Map<?, ?> uploadResult = cloudinary.uploader().upload(file.getBytes(), params);
        Object secureUrl = uploadResult.get("secure_url");
        if (secureUrl == null) {
            throw new IOException("Cloudinary no retornó la URL segura.");
        }
        return secureUrl.toString();
    }

    public String subirBase64(String dataUri, String carpeta) throws IOException {
        if (!configurado || cloudinary == null) {
            throw new IllegalStateException("Cloudinary no está configurado.");
        }
        if (dataUri == null || !dataUri.startsWith("data:image/")) {
            throw new IllegalArgumentException("Data URI de imagen inválido.");
        }
        String folderDestino = (carpeta != null && !carpeta.isBlank())
                ? "granifresh/" + carpeta.trim()
                : "granifresh/general";

        Map<?, ?> params = ObjectUtils.asMap(
                "folder", folderDestino,
                "resource_type", "image"
        );
        Map<?, ?> uploadResult = cloudinary.uploader().upload(dataUri, params);
        Object secureUrl = uploadResult.get("secure_url");
        if (secureUrl == null) {
            throw new IOException("Cloudinary no retornó URL segura.");
        }
        return secureUrl.toString();
    }
}
