package com.zhaking0512.cubeassistant;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(ProgressFiles.class);
        super.onCreate(state);
    }
}