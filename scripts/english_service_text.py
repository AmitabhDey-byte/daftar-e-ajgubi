"""Keep interface errors in English; leave Bengali speech untouched."""
from pathlib import Path

replacements={
'দপ্তরের নথিঘর এখন বন্ধ। একটু পরে চেষ্টা করুন।':'The records office is unavailable. Please try again shortly.',
'চিঠিটি পাওয়া গেল না।':'This letter could not be found.',
'কাজের কথাটা আরেকটু স্পষ্ট করে লিখুন।':'Please describe the assignment in a little more detail.',
'আগের ধাপটি এখনও শেষ হয়নি।':'The previous step has not finished yet.',
'চার কর্মীর কাজ ও যাচাই এখনও শেষ হয়নি।':'The four officers have not finished their work and review yet.',
'খেলার নকল টাকার থলিতে পাঁচ টাকা নেই।':'You need five play rupees to settle this bill.',
'চিঠিটি এই দপ্তরের খাতায় নেই।':'This letter does not belong to this session.',
'দরবার এখনও শুরু হয়নি।':'The court is not ready yet.',
'নকল টাকা এখনও জমা পড়েনি।':'The play money has not been received yet.',
'বাংলা কণ্ঠের মডেল এখনও প্রস্তুত হচ্ছে।':'The Bengali voice model is still being prepared.',
'বাংলা কণ্ঠ তৈরি করা যায়নি। ':'Bengali speech could not be generated. ',
'তৈরি কণ্ঠের মান যাচাইয়ে সমস্যা হয়েছে।':'The generated speech did not pass its quality check.',
'অডিও ফাইলটি পাওয়া যায়নি।':'The audio file could not be found.',
'কণ্ঠের ফাইলটি খালি।':'The audio file is empty.',
'কণ্ঠ তৈরি হতে বেশি সময় লাগছে। আবার চেষ্টা করুন।':'Speech generation timed out. Please try again.',
'কণ্ঠের স্থানীয় সংযোগ পাওয়া যায়নি।':'The local voice service is unavailable.',
'বাংলায় কথা লিখুন।':'Speech synthesis requires the Bengali spoken line.',
'কণ্ঠের কাজটি পাওয়া গেল না।':'This voice job could not be found.',
}
for filename in ['backend/bureau.py','backend/bureau_voice.py']:
    path=Path(filename);value=path.read_text(encoding='utf-8')
    for old,new in replacements.items():value=value.replace(old,new)
    path.write_text(value,encoding='utf-8')
