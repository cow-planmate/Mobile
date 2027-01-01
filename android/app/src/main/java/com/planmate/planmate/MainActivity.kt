package com.planmate.planmate

import android.graphics.Color
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.ReactApplication
import com.facebook.react.bridge.Arguments
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.facebook.react.uimanager.DisplayMetricsHolder

class MainActivity : ReactActivity() {

  private var lastKeyboardHeight = 0
  private var backgroundCleared = false

  override fun getMainComponentName(): String = "Mobile"

  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(null)
    WindowCompat.setDecorFitsSystemWindows(window, false)
    shrinkForKeyboard()
    reloadIfTextScaleChanged()
  }

  /**
   * 앱을 켠 채 휴대폰 글자 크기를 바꾸면 이 화면만 다시 만들어지고, React Native는 켤 때 잰
   * 글자 치수를 계속 쓴다. 배율이 달라졌으면 치수를 다시 재고 앱 화면을 새로 불러온다.
   */
  private fun reloadIfTextScaleChanged() {
    val previous = appliedTextScale
    appliedTextScale = currentTextScale()
    if (previous == null || previous == appliedTextScale) return
    reloadForTextScale()
  }

  // 앱은 기본보다 작은 글자를 따르지 않으므로 1보다 작은 값은 1과 같다.
  private fun currentTextScale() =
      application.resources.configuration.fontScale.coerceAtLeast(1f)

  /** 글자 치수를 다시 재고 앱 화면을 처음부터 새로 불러온다. */
  fun reloadForTextScale() {
    appliedTextScale = currentTextScale()
    DisplayMetricsHolder.initDisplayMetrics(application)
    (application as ReactApplication).reactHost?.reload("글자 크기 변경")
  }

  /**
   * 화면 끝까지 그리는 창은 adjustResize여도 자판이 떴을 때 줄어들지 않는다.
   * 자판 높이만큼 아래를 비워 입력칸이 가려지지 않게 한다.
   * SoftInputMode로 adjustNothing을 켠 화면은 스스로 피하므로 그대로 둔다.
   */
  private fun shrinkForKeyboard() {
    val content = findViewById<View>(android.R.id.content)
    ViewCompat.setOnApplyWindowInsetsListener(content) { view, insets ->
      val adjust =
          window.attributes.softInputMode and WindowManager.LayoutParams.SOFT_INPUT_MASK_ADJUST
      val keyboardHeight = insets.getInsets(WindowInsetsCompat.Type.ime()).bottom
      val keyboard =
          if (adjust == WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE) keyboardHeight else 0
      // 자판이 내려가는 동안 비워 둔 자리로 시작 화면의 파란 바탕이 비치지 않게 한다.
      if (keyboard > 0 && !backgroundCleared) {
        backgroundCleared = true
        window.setBackgroundDrawable(ColorDrawable(Color.WHITE))
      }
      view.setPadding(0, 0, 0, keyboard)
      notifyKeyboardResize(keyboardHeight)
      insets
    }
  }

  /**
   * React Native는 안드로이드에서 자판이 열리고 닫힐 때만 알려 준다. 열린 채 높이만 바뀌면
   * (이모지 자판 등) 자판을 피하던 창이 다시 가려지므로, iOS처럼 바뀐 자리로 한 번 더 알린다.
   * 창을 띄운 채 다른 앱에 다녀오면 열릴 때 알려 주는 자리도 화면 맨 아래로 틀리므로,
   * 열릴 때도 React Native가 알린 뒤에 바른 자리를 다시 알린다.
   */
  private fun notifyKeyboardResize(height: Int) {
    val previous = lastKeyboardHeight
    lastKeyboardHeight = height
    if (height == 0 || previous == height) return
    val density = resources.displayMetrics.density.toDouble()
    val bars =
        ViewCompat.getRootWindowInsets(window.decorView)
            ?.getInsets(WindowInsetsCompat.Type.systemBars())
            ?.bottom ?: 0
    // React Native가 보내는 것과 같은 모양이다(ReactRootView.createKeyboardEventPayload).
    val event =
        Arguments.createMap().apply {
          putMap(
              "endCoordinates",
              Arguments.createMap().apply {
                putDouble("screenX", 0.0)
                putDouble("screenY", (window.decorView.height - height) / density)
                putDouble("width", window.decorView.width / density)
                putDouble("height", (height - bars) / density)
              })
          putString("easing", "keyboard")
          putDouble("duration", 0.0)
        }
    window.decorView.post {
      (application as ReactApplication)
          .reactHost
          ?.currentReactContext
          ?.emitDeviceEvent("keyboardDidShow", event)
    }
  }

  private companion object {
    /** 지금 앱 화면이 쓰는 글자 배율. 화면이 다시 만들어져도 남아 있어야 해서 여기에 둔다. */
    var appliedTextScale: Float? = null
  }
}
