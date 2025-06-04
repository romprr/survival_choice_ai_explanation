let DATA = null;

let ACTIONS = null;

let NB_ROWS = 18;


let X_train = DATA;

let X_test = DATA;

let y_train = ACTIONS;

let y_test = ACTIONS;



let y_shifted = y_train.map(v => v+1) // Ici on repasse tout à +1 pour suivre le modèle

X_train = X_train.map(board =>
  board.map(row =>
    row.map(cell => [cell])
  )
);

let X = tf.tensor4d(X_train, [X_train.length, NB_ROWS, 3, 1])
let y = tf.tensor1d(y_train, 'float32')

// Validation data



X_test = X_test.map(board =>
  board.map(row =>
    row.map(cell => [cell])
  )
);


let y_test_shifted = y_test.map(v => v+1) // Ici on repasse tout à +1 pour suivre le modèle

let X_eval = tf.tensor4d(X_train, [X_train.length, NB_ROWS, 3, 1])
let y_eval = tf.tensor1d(y_train, 'float32')

// Model

let model = tf.sequential();

model.add(
    tf.layers.conv2d({
        inputShape: [NB_ROWS, 3, 1],
        filters : 8,
        kernelSize : 3,
        activation: 'relu'
    })
)
model.add(tf.layers.flatten());
model.add(tf.layers.dense({units: 16, activation: 'relu'}));
model.add(tf.layers.dense({ units: 3, activation: 'softmax'}));

model.compile({
    optimizer: tf.train.adam(0.01),
    loss: 'sparseCategoricalCrossentropy',
    metrics: [
      'accuracy',
      'precision',
      tf.metrics.recall
    ]
})


async function fitModel(model, X, y) {
    await model.fit(X, y, {
      epochs: 5,
      shuffle: true,
    //   callbacks: tf.callbacks.earlyStopping({ monitor: 'loss', patience: 5 }),
      callbacks: {
        onTrainEnd: async (epoch, logs) => {
        console.log("onTrainEnd" + epoch + JSON.stringify(logs))
        },
        onEpochEnd: async (epoch, logs) => {
        console.log("onEpochEnd" + epoch + JSON.stringify(logs))
        }
    }
    });

    
}

async function evaluateModel(model, X, y) {
    let evalResult = model.evaluate(X, y);
    console.log("Loss:");
    evalResult[0].print();
    console.log("Accuracy:");
    evalResult[1].print();
    console.log("Precision:");
    evalResult[2].print();
    console.log("Recall:");
    evalResult[3].print();
}

await fitModel(model, X, y);

await evaluateModel(model, X_eval, y_eval)
