package kr.linkdole.kkiri.tracker;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNull;

import org.json.JSONObject;
import org.junit.Test;

/** 장소마다 고른 알림만 울리는지 (src/services/alerts.js 와 같은 규칙) */
public class InboxTest {
    private static JSONObject event(String type, String kind) throws Exception {
        return new JSONObject("{'type':{'stringValue':'" + type + "'},'kind':{'stringValue':'" + kind + "'},'uid':{'stringValue':'mom'},'nickname':{'stringValue':'엄마'},"
            + "'placeId':{'stringValue':'p'},'placeName':{'stringValue':'집'},'text':{'stringValue':'집 곧 도착'},'notify':{'booleanValue':true}}");
    }

    @Test
    public void 고르지_않으면_도착과_출발만() throws Exception {
        assertEquals("엄마 · 집 도착", Inbox.line(event("arrive", ""), "me", null));
        assertEquals("엄마 · 집에서 출발", Inbox.line(event("leave", ""), "me", new JSONObject()));
        assertNull(Inbox.line(event("msg", "near"), "me", null));
        assertNull(Inbox.line(event("arrive", ""), "mom", null));
    }

    @Test
    public void 도시_소식과_귤이() throws Exception {
        assertEquals("엄마 · 제주 → 서울 도착", Inbox.line(event("msg", "city").put("text", new JSONObject("{'stringValue':'제주 → 서울 도착'}")), "me", null));
        assertEquals("엄마: 안녕!×3", Inbox.line(event("msg", "").put("text", new JSONObject("{'stringValue':'[안녕!|hi]×3'}")), "me", null));
    }

    @Test
    public void 사람마다_고른_것만() throws Exception {
        JSONObject alerts = new JSONObject("{'p':{'on':true,'who':{'mom':'n'}}}");
        assertEquals("엄마 · 집 곧 도착", Inbox.line(event("msg", "near"), "me", alerts));
        assertNull(Inbox.line(event("arrive", ""), "me", alerts));
        assertEquals("엄마 · 집 도착", Inbox.line(event("arrive", ""), "me", new JSONObject("{'p':{'on':true,'who':{'dad':''}}}")));
        assertNull(Inbox.line(event("arrive", ""), "me", new JSONObject("{'p':{'on':false,'who':{}}}")));
        assertEquals("엄마: 집 곧 도착", Inbox.line(event("msg", ""), "me", new JSONObject("{'p':{'on':false}}")));
    }
}
