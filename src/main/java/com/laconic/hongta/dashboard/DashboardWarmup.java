package com.laconic.hongta.dashboard;

import com.laconic.hongta.dashboard.engine.CardEngine;
import com.laconic.hongta.dashboard.model.DashboardData;
import com.laconic.hongta.dashboard.serviceimpl.DashboardDataLoader;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/** Loads store collections and parses them into the JS engine before the first user hits /summary. */
@Component
public class DashboardWarmup implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DashboardWarmup.class);

    private final DashboardDataLoader loader;
    private final CardEngine engine;

    public DashboardWarmup(DashboardDataLoader loader, CardEngine engine) {
        this.loader = loader;
        this.engine = engine;
    }

    @Override
    public void run(ApplicationArguments args) {
        long started = System.currentTimeMillis();
        try {
            DashboardData data = loader.reload();
            engine.warm(data);
            // One full rules pass so Truffle can compile hot paths before users arrive.
            // One summary-shaped rules pass (skip job ids / reconcile) so Truffle sees the hot path.
            String emptyInput = "{\"currentUser\":{\"uid\":\"0\",\"email\":\"warmup@local\",\"name\":\"warmup\","
                    + "\"profile\":{\"id\":\"0\",\"uid\":\"0\",\"email\":\"warmup@local\",\"role\":\"admin\","
                    + "\"department\":\"\",\"displayName\":\"warmup\",\"name\":\"warmup\",\"paul\":true,"
                    + "\"perms\":{\"pages\":{\"dashboard\":true},\"caps\":{}}}},"
                    + "\"filters\":{\"year\":\"\",\"month\":\"\",\"owner\":\"\"},\"viewDept\":\"purchasing\","
                    + "\"summaryOnly\":true,\"skipReconcile\":true}";
            engine.run(emptyInput, data);
            log.info("Dashboard engine warmed in {} ms (projects json {} KB)",
                    System.currentTimeMillis() - started,
                    data.projectsJson().length() / 1024);
        } catch (Exception exception) {
            log.warn("Dashboard warmup failed; the first /summary call will be slower: {}", exception.toString());
        }
    }
}
