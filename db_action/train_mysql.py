import db_action.learning as learn
import string

prev_word = " "
current_word = " "

def train_mysql_txt(file):
    print("trying to open file")

    text = file.read().decode("utf-8")
    words = [word.strip(string.punctuation) for word in text.split()]
    words = [word for word in words if word]
    
    global prev_word
    global current_word
    for i in words:
        current_word = i
        if len(current_word) > 30:
            continue
        learn.insert_word(prev_word ,current_word)
        prev_word = current_word    
    print("completed training data on current file")
    