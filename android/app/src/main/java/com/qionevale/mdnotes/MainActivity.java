package com.qionevale.mdnotes;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(MdFilesPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
