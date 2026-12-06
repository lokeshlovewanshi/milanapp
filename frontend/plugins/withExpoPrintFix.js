const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MARKER = '// @generated withExpoPrintFix';

const PATCHED_BODY = `package expo.modules.print
${MARKER}

import android.annotation.SuppressLint
import android.content.Context
import android.os.ParcelFileDescriptor
import android.print.PageRange
import android.print.PrintAttributes
import android.print.PrintDocumentAdapter
import android.print.PrintDocumentAdapterLayoutCallback
import android.print.PrintDocumentAdapterWriteCallback
import android.print.PrintDocumentInfo
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.annotation.UiThread
import expo.modules.kotlin.exception.CodedException
import java.io.File
import java.util.concurrent.atomic.AtomicBoolean

import kotlin.math.roundToInt

internal class PrintPDFRenderTask(private val context: Context, private val options: PrintOptions) {
  private val PIXELS_PER_INCH = 72
  private val MILS_PER_INCH = 1000.0
  private val PIXELS_PER_MIL = PIXELS_PER_INCH / MILS_PER_INCH
  private val DEFAULT_MEDIA_WIDTH = 612
  private val DEFAULT_MEDIA_HEIGHT = 792
  private lateinit var outputFile: File
  private lateinit var callbacks: Callbacks
  private lateinit var webView: WebView
  private var fileDescriptor: ParcelFileDescriptor? = null
  private lateinit var document: PrintDocumentAdapter
  private var numberOfPages = 0
  private val completed = AtomicBoolean(false)

  private fun closeFd() {
    try {
      fileDescriptor?.close()
    } catch (_: Exception) {
    }
    fileDescriptor = null
  }

  private fun finishSuccess(doc: PrintDocumentAdapter, file: File?, pages: Int) {
    closeFd()
    if (completed.compareAndSet(false, true)) {
      callbacks.onRenderFinished(doc, file, pages)
    }
  }

  private fun finishError(ex: CodedException) {
    closeFd()
    if (completed.compareAndSet(false, true)) {
      callbacks.onRenderError(ex)
    }
  }

  @UiThread
  fun render(outputFile: File?, fileDescriptor: ParcelFileDescriptor?, callbacks: Callbacks) {
    this.callbacks = callbacks
    this.fileDescriptor = fileDescriptor
    outputFile?.let {
      this.outputFile = it
    }

    val html = options.html ?: ""
    webView = WebView(context)
    val settings = webView.settings
    settings.defaultTextEncodingName = "UTF-8"
    webView.webViewClient = webViewClient
    options.textZoom?.let { textZoom ->
      webView.settings.textZoom = textZoom
    }
    webView.loadDataWithBaseURL(null, html, "text/html; charset=utf-8", "UTF-8", null)
  }

  private val printAttributes: PrintAttributes
    get() {
      val builder = PrintAttributes.Builder()
      if (options.html != null) {
        var width = DEFAULT_MEDIA_WIDTH
        var height = DEFAULT_MEDIA_HEIGHT
        options.width?.let {
          width = it
        }

        options.height?.let {
          height = it
        }

        var mediaSize = PrintAttributes.MediaSize(
          "id",
          "label",
          (width / PIXELS_PER_MIL).roundToInt(),
          (height / PIXELS_PER_MIL).roundToInt()
        )
        options.orientation?.let {
          if (it === "landscape") {
            mediaSize = mediaSize.asLandscape()
          }
        }
        builder
          .setMediaSize(mediaSize)
          .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
          .setResolution(PrintAttributes.Resolution("id", "label", PIXELS_PER_INCH, PIXELS_PER_INCH))
      }
      return builder.build()
    }

  private val webViewClient: WebViewClient = object : WebViewClient() {
    override fun shouldOverrideUrlLoading(view: WebView, url: String): Boolean {
      return false
    }

    override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
      if (request.isForMainFrame) {
        finishError(PdfWriteException())
      }
    }

    @SuppressLint("NewApi")
    override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
      finishError(PdfWriteException())
      return true
    }

    override fun onPageFinished(view: WebView, url: String) {
      if (completed.get()) return
      document = view.createPrintDocumentAdapter("Document")
      val attrs = printAttributes
      @SuppressLint("Range")
      val pageHeight = PIXELS_PER_MIL * attrs.mediaSize!!.heightMils
      numberOfPages = 1 + (view.contentHeight / pageHeight).toInt()

      val fd = fileDescriptor
      if (fd == null) {
        document.onLayout(null, attrs, null, object : PrintDocumentAdapterLayoutCallback() {}, null)
        finishSuccess(document, null, numberOfPages)
        return
      }

      document.onLayout(
        null,
        attrs,
        null,
        object : PrintDocumentAdapterLayoutCallback() {
          override fun onLayoutFinished(info: PrintDocumentInfo?, changed: Boolean) {
            if (completed.get()) return
            if (info != null && info.pageCount > 0) {
              numberOfPages = info.pageCount
            }
            document.onWrite(arrayOf(PageRange.ALL_PAGES), fd, null, printDocumentWriteCallback)
          }

          override fun onLayoutFailed(error: CharSequence?) {
            finishError(PdfWriteException())
          }

          override fun onLayoutCancelled() {
            finishError(PdfWriteException())
          }
        },
        null
      )
    }
  }

  private val printDocumentWriteCallback: PrintDocumentAdapterWriteCallback = object : PrintDocumentAdapterWriteCallback() {
    override fun onWriteFinished(pages: Array<PageRange>) {
      finishSuccess(document, outputFile, numberOfPages)
    }

    override fun onWriteFailed(error: CharSequence?) {
      finishError(PdfWriteException())
    }
  }

  abstract class Callbacks {
    open fun onRenderFinished(document: PrintDocumentAdapter, outputFile: File?, numberOfPages: Int) = Unit

    open fun onRenderError(exception: CodedException) = Unit
  }
}
`;

/**
 * Fix Chromium WebView onLayout/onWrite race, unhandled WebView errors, and
 * unclosed ParcelFileDescriptor in expo-print's PrintPDFRenderTask.kt.
 */
const withExpoPrintFix = (config) =>
  withDangerousMod(config, [
    'android',
    async (cfg) => {
      const target = path.join(
        cfg.modRequest.projectRoot,
        'node_modules',
        'expo-print',
        'android',
        'src',
        'main',
        'java',
        'expo',
        'modules',
        'print',
        'PrintPDFRenderTask.kt'
      );
      if (!fs.existsSync(target)) {
        console.warn('[withExpoPrintFix] PrintPDFRenderTask.kt not found at', target);
        return cfg;
      }
      const current = fs.readFileSync(target, 'utf8');
      if (current.includes(MARKER)) {
        return cfg;
      }
      fs.writeFileSync(target, PATCHED_BODY, 'utf8');
      console.log('[withExpoPrintFix] Patched PrintPDFRenderTask.kt for safe async WebView PDF export.');
      return cfg;
    },
  ]);

module.exports = withExpoPrintFix;
