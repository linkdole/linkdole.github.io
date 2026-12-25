package kr.linkdole.kkiri.tracker;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** 폰을 껐다 켜거나 앱을 새로 고친 뒤 위치 공유를 이어 간다 */
public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (TrackerService.always(context)) TrackerService.sync(context);
    }
}
