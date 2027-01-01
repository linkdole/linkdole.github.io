package kr.linkdole.kkiri.tracker;

import static org.junit.Assert.assertTrue;

import java.nio.file.Files;
import java.nio.file.Paths;
import org.junit.Test;

/** 안드로이드에서 쓰는 엔진으로도 판단 코드가 그대로 도는지 */
public class BrainTest {
    private String step(Brain b, String state, double lat, long now) {
        return b.run("{\"config\":{\"projectId\":\"p\",\"uid\":\"me\",\"rooms\":[{\"gid\":\"g\",\"nickname\":\"엄마\",\"places\":[{\"id\":\"home\",\"name\":\"집\",\"lat\":33.5,\"lng\":126.5,\"radius\":100,\"notify\":true}]}]},"
            + "\"state\":" + state + ",\"fix\":{\"lat\":" + lat + ",\"lng\":126.5,\"accuracy\":10,\"speed\":null,\"heading\":null,\"time\":" + now + "},\"battery\":70,\"charging\":true,\"now\":" + now + ",\"foreground\":false}");
    }

    private String state(String out) {
        int from = out.indexOf("\"state\":") + 8, to = out.lastIndexOf(",\"mode\":");
        return out.substring(from, to);
    }

    @Test
    public void readsPlaces() throws Exception {
        Brain b = new Brain(new String(Files.readAllBytes(Paths.get("src/main/assets/kkiri-brain.js")), "UTF-8"));
        String out = b.places("{\"documents\":[{\"name\":\"a/places/son\",\"fields\":{\"name\":{\"stringValue\":\"아들 집\"},\"lat\":{\"doubleValue\":33.5},\"lng\":{\"integerValue\":\"126\"},\"radius\":{\"integerValue\":\"100\"},\"notify\":{\"booleanValue\":true}}}]}");
        assertTrue(out, out.contains("\"id\":\"son\"") && out.contains("아들 집") && out.contains("\"radius\":100"));
        assertTrue(b.places("{}").equals("[]"));
    }

    @Test
    public void leavesHomeAndRests() throws Exception {
        Brain b = new Brain(new String(Files.readAllBytes(Paths.get("src/main/assets/kkiri-brain.js")), "UTF-8"));
        long t = 1_800_000_000_000L;
        String out = step(b, "null", 33.5, t);
        assertTrue(out, out.contains("/locations/me") && out.contains("\"mode\":\"active\""));
        out = step(b, state(out), 33.5, t + 200_000);
        assertTrue(out, out.contains("\"mode\":\"rest\""));
        StringBuilder all = new StringBuilder();
        double lat = 33.5;
        for (int i = 1; i <= 30; i++) {
            lat += 0.0002;
            out = step(b, state(out), lat, t + 200_000 + i * 15_000L);
            all.append(out);
        }
        assertTrue(all.toString().contains("\"stringValue\":\"leave\""));
        assertTrue(all.toString().contains("appendMissingElements"));
    }
}
