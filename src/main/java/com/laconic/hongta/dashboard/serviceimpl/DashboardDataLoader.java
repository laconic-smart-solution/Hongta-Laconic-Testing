package com.laconic.hongta.dashboard.serviceimpl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.laconic.hongta.dashboard.model.DashboardData;
import com.laconic.hongta.store.model.StoredDoc;
import com.laconic.hongta.store.repository.StoreRepository;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Keeps the card rules' documents in memory and reads them again only after one of them changes. */
@Component
public class DashboardDataLoader {

    private static final List<String> COLLECTIONS =
            List.of("projects", "customers", "groups", "users", "creditNoteWait");
    /** The same limit the web app used when it downloaded these collections itself, with room to grow. */
    private static final int MAX_ROWS = 20000;

    private final StoreRepository store;
    private final ObjectMapper json;
    private DashboardData cached;

    public DashboardDataLoader(StoreRepository store, ObjectMapper json) {
        this.store = store;
        this.json = json;
    }

    public synchronized DashboardData load() {
        String version = store.version(COLLECTIONS);
        if (cached == null || !cached.version().equals(version)) {
            Map<String, ObjectNode> projects = read("projects");
            cached = new DashboardData(version, array(projects), array(read("customers")), array(read("groups")),
                    array(read("users")), array(read("creditNoteWait")), projects);
        }
        return cached;
    }

    /** Documents by id; one that is not a JSON object is left out rather than failing the dashboard. */
    private Map<String, ObjectNode> read(String collection) {
        Map<String, ObjectNode> documents = new LinkedHashMap<>();
        for (StoredDoc doc : store.list(collection, 1, MAX_ROWS)) {
            if (doc.body() == null || doc.body().isBlank()) {
                continue;
            }
            try {
                JsonNode node = json.readTree(doc.body());
                if (node instanceof ObjectNode object) {
                    object.put("id", doc.docKey());
                    documents.put(doc.docKey(), object);
                }
            } catch (Exception ignored) {
                // Unreadable body.
            }
        }
        return documents;
    }

    private String array(Map<String, ObjectNode> documents) {
        ArrayNode array = json.createArrayNode();
        documents.values().forEach(array::add);
        return array.toString();
    }
}
